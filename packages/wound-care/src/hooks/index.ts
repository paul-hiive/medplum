// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import { useMedplum } from '@medplum/react-hooks';
import { useCallback, useEffect, useState } from 'react';
import type { Condition, Observation } from '@medplum/fhirtypes';
import type { WoundSummary, WoundMeasurement, HealingDataPoint, WoundAlert, WoundAssessment, HealingStatus, WoundClassification } from '../types';
import { WOUND_CLASSIFICATION_CODES, WOUND_OBSERVATION_CODES } from '../constants';
import { buildHealingTrajectory, calculateSurfaceArea } from '../fhir-utils';

/**
 * Extracts a WoundClassification from a FHIR Condition's code.
 * @param condition - The FHIR Condition resource.
 * @returns The wound classification.
 */
function classificationFromCondition(condition: Condition): WoundClassification {
  const coding = condition.code?.coding?.[0];
  if (coding?.code) {
    for (const [classification, snomed] of Object.entries(WOUND_CLASSIFICATION_CODES)) {
      if (snomed.code === coding.code) {
        return classification as WoundClassification;
      }
    }
  }
  return 'other';
}

/**
 * Hook that loads wound conditions for a given patient and returns
 * WoundSummary[] along with alerts.
 *
 * @param patientId - The FHIR Patient ID.
 * @returns Object with wounds, alerts, loading, and error.
 */
export function useWounds(patientId: string | undefined): {
  wounds: WoundSummary[];
  alerts: WoundAlert[];
  loading: boolean;
  error: Error | undefined;
  refresh: () => void;
} {
  const medplum = useMedplum();
  const [wounds, setWounds] = useState<WoundSummary[]>([]);
  const [alerts, setAlerts] = useState<WoundAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | undefined>();
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    if (!patientId) {
      setWounds([]);
      setAlerts([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    (async () => {
      try {
        // Search for wound conditions
        const conditions: Condition[] = await medplum.searchResources('Condition', {
          subject: `Patient/${patientId}`,
          category: 'http://snomed.info/sct|416462003', // Wound
          _sort: '-onset-date',
        });

        if (cancelled) {
          return;
        }

        const summaries: WoundSummary[] = [];
        const allAlerts: WoundAlert[] = [];

        for (const condition of conditions) {
          const conditionId = condition.id;
          if (!conditionId) {
            continue;
          }

          // Fetch latest measurements for each wound
          const observations: Observation[] = await medplum.searchResources('Observation', {
            subject: `Patient/${patientId}`,
            'focus': `Condition/${conditionId}`,
            code: WOUND_OBSERVATION_CODES.woundLength.code,
            _sort: '-date',
            _count: '2',
          });

          const classification = classificationFromCondition(condition);
          const location = condition.bodySite?.[0]?.coding?.[0]?.display ?? 'Unknown';
          const locationCode = condition.bodySite?.[0]?.coding?.[0]?.code;
          const onset = condition.onsetDateTime ?? '';

          // Simple area calculation from available observations
          const lengthObs = observations.find(
            (o) => o.code?.coding?.[0]?.code === WOUND_OBSERVATION_CODES.woundLength.code
          );
          const widthObs = observations.find(
            (o) => o.code?.coding?.[0]?.code === WOUND_OBSERVATION_CODES.woundWidth.code
          );
          const currentLength = lengthObs?.valueQuantity?.value ?? 0;
          const currentWidth = widthObs?.valueQuantity?.value ?? 0;

          const currentArea = calculateSurfaceArea(currentLength, currentWidth);

          // Determine healing status from condition notes or clinical status
          let healingStatus: HealingStatus = 'healing-appropriately';
          const clinicalStatus = condition.clinicalStatus?.coding?.[0]?.code;
          if (clinicalStatus === 'resolved') {
            healingStatus = 'healed';
          }

          const summary: WoundSummary = {
            id: conditionId,
            classification,
            location,
            locationCode,
            onset,
            currentLength,
            currentWidth,
            currentArea,
            percentReduction: 0,
            healingStatus,
          };

          summaries.push(summary);
        }

        if (!cancelled) {
          setWounds(summaries);
          setAlerts(allAlerts);
          setError(undefined);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [medplum, patientId, refreshKey]);

  return { wounds, alerts, loading, error, refresh };
}

/**
 * Hook for loading measurement history and healing trajectory for a single wound.
 *
 * @param patientId - The FHIR Patient ID.
 * @param conditionId - The FHIR Condition ID for the wound.
 * @returns Measurements, trajectory, loading state, and error.
 */
export function useWoundMeasurements(
  patientId: string | undefined,
  conditionId: string | undefined
): {
  measurements: WoundMeasurement[];
  trajectory: HealingDataPoint[];
  loading: boolean;
  error: Error | undefined;
} {
  const medplum = useMedplum();
  const [measurements, setMeasurements] = useState<WoundMeasurement[]>([]);
  const [trajectory, setTrajectory] = useState<HealingDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | undefined>();

  useEffect(() => {
    if (!patientId || !conditionId) {
      setMeasurements([]);
      setTrajectory([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    (async () => {
      try {
        // Fetch all measurement observations linked to this wound condition
        const observations: Observation[] = await medplum.searchResources('Observation', {
          subject: `Patient/${patientId}`,
          'focus': `Condition/${conditionId}`,
          _sort: 'date',
          _count: '500',
        });

        if (cancelled) {
          return;
        }

        // Group observations by date
        const byDate = new Map<string, { lengthCm: number; widthCm: number; depthCm: number; surfaceAreaCm2: number }>();

        for (const obs of observations) {
          const date = obs.effectiveDateTime ?? '';
          if (!date) {
            continue;
          }
          const code = obs.code?.coding?.[0]?.code;
          const value = obs.valueQuantity?.value;
          if (code === undefined || value === undefined) {
            continue;
          }

          if (!byDate.has(date)) {
            byDate.set(date, { lengthCm: 0, widthCm: 0, depthCm: 0, surfaceAreaCm2: 0 });
          }
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          const entry = byDate.get(date)!;

          if (code === WOUND_OBSERVATION_CODES.woundLength.code) {
            entry.lengthCm = value;
          } else if (code === WOUND_OBSERVATION_CODES.woundWidth.code) {
            entry.widthCm = value;
          } else if (code === WOUND_OBSERVATION_CODES.woundDepth.code) {
            entry.depthCm = value;
          }
        }

        const meas: WoundMeasurement[] = [];
        for (const [date, data] of byDate) {
          const area = calculateSurfaceArea(data.lengthCm, data.widthCm);
          meas.push({
            date,
            lengthCm: data.lengthCm,
            widthCm: data.widthCm,
            depthCm: data.depthCm,
            surfaceAreaCm2: area,
          });
        }

        const traj = buildHealingTrajectory(meas);

        if (!cancelled) {
          setMeasurements(meas);
          setTrajectory(traj);
          setError(undefined);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [medplum, patientId, conditionId]);

  return { measurements, trajectory, loading, error };
}

/**
 * Hook for submitting a wound assessment as FHIR resources.
 * Creates a Condition, Observations, and optionally an Encounter.
 * @param patientId - The FHIR Patient ID.
 * @returns Object with submitting state, error, and submitAssessment function.
 */
export function useWoundAssessment(patientId: string | undefined): {
  submitting: boolean;
  error: Error | undefined;
  submitAssessment: (assessment: WoundAssessment) => Promise<string | undefined>;
} {
  const medplum = useMedplum();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<Error | undefined>();

  const submitAssessment = useCallback(
    async (assessment: WoundAssessment): Promise<string | undefined> => {
      if (!patientId) {
        return undefined;
      }
      setSubmitting(true);
      setError(undefined);
      try {
        // Import FHIR utils dynamically to create resources
        const { createWoundCondition, createMeasurementObservations } = await import('../fhir-utils');

        // patientId is already on the assessment object
        const assessmentWithPatient = { ...assessment, patientId };
        const condition = createWoundCondition(assessmentWithPatient);
        const created = await medplum.createResource(condition);

        if (created.id) {
          const observations = createMeasurementObservations(assessmentWithPatient);
          for (const obs of observations) {
            await medplum.createResource(obs);
          }
        }

        return created.id;
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
        return undefined;
      } finally {
        setSubmitting(false);
      }
    },
    [medplum, patientId]
  );

  return { submitting, error, submitAssessment };
}
