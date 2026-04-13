// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Loading, useMedplum } from '@medplum/react';
import type { Condition, Observation, Patient } from '@medplum/fhirtypes';
import { WoundCareDashboard } from '@medplum/wound-care';
import type { WoundSummary, HealingStatus, WoundClassification } from '@medplum/wound-care';
import type { JSX } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';

const WOUND_CLASSIFICATION_CODES: Record<string, { code: string; display: string }> = {
  'pressure-injury': { code: '1163215007', display: 'Pressure injury' },
  'diabetic-ulcer': { code: '280137006', display: 'Diabetic foot ulcer' },
  'venous-ulcer': { code: '404223003', display: 'Venous leg ulcer' },
  'arterial-ulcer': { code: '95345008', display: 'Arterial ulcer' },
  'surgical-wound': { code: '441509004', display: 'Surgical wound' },
  'traumatic-wound': { code: '283682007', display: 'Traumatic wound' },
  burn: { code: '125666000', display: 'Burn' },
  'skin-tear': { code: '283545005', display: 'Skin tear' },
  other: { code: '416462003', display: 'Wound' },
};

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
 * Wound Care page that loads a patient's wound data from FHIR and renders the WoundCareDashboard.
 * @returns The rendered page.
 */
export function WoundCarePage(): JSX.Element {
  const medplum = useMedplum();
  const { id } = useParams() as { id: string };
  const [patient, setPatient] = useState<Patient>();
  const [wounds, setWounds] = useState<WoundSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [pat, conditions] = await Promise.all([
        medplum.readResource('Patient', id),
        medplum.searchResources('Condition', {
          subject: `Patient/${id}`,
          category: 'http://snomed.info/sct|416462003',
          _sort: '-onset-date',
        }),
      ]);
      setPatient(pat);

      const summaries: WoundSummary[] = [];
      for (const condition of conditions as Condition[]) {
        const conditionId = condition.id;
        if (!conditionId) {
          continue;
        }

        const observations: Observation[] = await medplum.searchResources('Observation', {
          subject: `Patient/${id}`,
          focus: `Condition/${conditionId}`,
          _sort: '-date',
          _count: '2',
        });

        const classification = classificationFromCondition(condition);
        const location = condition.bodySite?.[0]?.coding?.[0]?.display ?? 'Unknown';
        const locationCode = condition.bodySite?.[0]?.coding?.[0]?.code;
        const onset = condition.onsetDateTime ?? '';

        const lengthObs = observations.find((o) => o.code?.coding?.[0]?.code === '39126-8');
        const widthObs = observations.find((o) => o.code?.coding?.[0]?.code === '39125-0');
        const currentLength = lengthObs?.valueQuantity?.value ?? 0;
        const currentWidth = widthObs?.valueQuantity?.value ?? 0;
        const currentArea = currentLength * currentWidth;

        let healingStatus: HealingStatus = 'healing-appropriately';
        const clinicalStatus = condition.clinicalStatus?.coding?.[0]?.code;
        if (clinicalStatus === 'resolved') {
          healingStatus = 'healed';
        }

        summaries.push({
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
        });
      }
      setWounds(summaries);
    } catch (err) {
      console.error('Failed to load wound data:', err);
    } finally {
      setLoading(false);
    }
  }, [medplum, id]);

  useEffect(() => {
    loadData().catch(console.error);
  }, [loadData]);

  if (loading) {
    return <Loading />;
  }

  const patientName = patient
    ? [patient.name?.[0]?.given?.join(' '), patient.name?.[0]?.family].filter(Boolean).join(' ')
    : undefined;

  return (
    <div style={{ padding: '16px' }}>
      <WoundCareDashboard patientId={id} patientName={patientName} wounds={wounds} />
    </div>
  );
}
