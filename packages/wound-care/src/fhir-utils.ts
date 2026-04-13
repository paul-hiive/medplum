// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { CarePlan, CodeableConcept, Condition, Encounter, Goal, Observation, Patient, Reference } from '@medplum/fhirtypes';
import { LOINC_SYSTEM, SNOMED_SYSTEM, WOUND_CLASSIFICATION_CODES, WOUND_OBSERVATION_CODES } from './constants';
import type {
  HealingDataPoint,
  InfectionAssessmentData,
  VitalSigns,
  WoundAlert,
  WoundAssessment,
  WoundBedComposition,
  WoundMeasurement,
  WoundSummary,
  WoundTreatmentPlan,
} from './types';

/**
 * Creates a FHIR Condition resource representing a wound.
 * @param assessment - The wound assessment data.
 * @returns A FHIR Condition resource.
 */
export function createWoundCondition(assessment: WoundAssessment): Condition {
  const classCode = WOUND_CLASSIFICATION_CODES[assessment.classification];
  return {
    resourceType: 'Condition',
    identifier: [{ system: 'urn:wound-id', value: assessment.woundId }],
    clinicalStatus: {
      coding: [
        {
          system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
          code: assessment.healingStatus === 'healed' ? 'resolved' : 'active',
        },
      ],
    },
    category: [
      {
        coding: [{ system: SNOMED_SYSTEM, code: '416462003', display: 'Wound' }],
      },
    ],
    code: classCode
      ? {
          coding: [{ system: SNOMED_SYSTEM, code: classCode.code, display: classCode.display }],
        }
      : undefined,
    bodySite: [
      {
        coding: [{ system: SNOMED_SYSTEM, code: assessment.bodysite }],
      },
    ],
    subject: { reference: `Patient/${assessment.patientId}` },
    onsetDateTime: assessment.date,
    recorder: { reference: `Practitioner/${assessment.clinicianId}` },
  };
}

/**
 * Creates FHIR Observation resources for wound measurements.
 * @param assessment - The wound assessment data.
 * @param encounterId - Optional encounter ID to link observations to.
 * @returns An array of FHIR Observation resources.
 */
export function createMeasurementObservations(
  assessment: WoundAssessment,
  encounterId?: string
): Observation[] {
  const patientRef: Reference<Patient> = { reference: `Patient/${assessment.patientId}` };
  const encounterRef: Reference<Encounter> | undefined = encounterId ? { reference: `Encounter/${encounterId}` } : undefined;
  const effectiveDateTime = assessment.date;

  const observations: Observation[] = [];

  const addObs = (loincEntry: { code: string; display: string }, value: number, unit: string): void => {
    observations.push({
      resourceType: 'Observation',
      status: 'final',
      category: [
        {
          coding: [
            {
              system: 'http://terminology.hl7.org/CodeSystem/observation-category',
              code: 'exam',
              display: 'Exam',
            },
          ],
        },
      ],
      code: {
        coding: [{ system: LOINC_SYSTEM, code: loincEntry.code, display: loincEntry.display }],
      },
      subject: patientRef,
      encounter: encounterRef,
      effectiveDateTime,
      valueQuantity: { value, unit, system: 'http://unitsofmeasure.org', code: unit },
    });
  };

  addObs(WOUND_OBSERVATION_CODES.woundLength, assessment.measurement.lengthCm, 'cm');
  addObs(WOUND_OBSERVATION_CODES.woundWidth, assessment.measurement.widthCm, 'cm');
  addObs(WOUND_OBSERVATION_CODES.woundDepth, assessment.measurement.depthCm, 'cm');
  addObs(WOUND_OBSERVATION_CODES.woundArea, assessment.measurement.surfaceAreaCm2, 'cm2');

  return observations;
}

/**
 * Creates FHIR Observation resources for wound bed composition.
 * @param composition - The wound bed composition percentages.
 * @param patientId - The patient ID.
 * @param date - The observation date.
 * @returns An array of FHIR Observation resources.
 */
export function createWoundBedObservations(
  composition: WoundBedComposition,
  patientId: string,
  date: string
): Observation[] {
  const patientRef: Reference<Patient> = { reference: `Patient/${patientId}` };
  const entries: { code: { code: string; display: string }; value: number }[] = [
    { code: WOUND_OBSERVATION_CODES.woundBedGranulation, value: composition.granulation },
    { code: WOUND_OBSERVATION_CODES.woundBedEpithelial, value: composition.epithelial },
    { code: WOUND_OBSERVATION_CODES.woundBedSlough, value: composition.slough },
    { code: WOUND_OBSERVATION_CODES.woundBedEschar, value: composition.eschar },
  ];

  return entries.map((entry) => ({
    resourceType: 'Observation' as const,
    status: 'final' as const,
    code: {
      coding: [{ system: LOINC_SYSTEM, code: entry.code.code, display: entry.code.display }],
    },
    subject: patientRef,
    effectiveDateTime: date,
    valueQuantity: { value: entry.value, unit: '%', system: 'http://unitsofmeasure.org', code: '%' },
  }));
}

/**
 * Creates a FHIR Encounter for a wound care visit.
 * @param patientId - The patient ID.
 * @param clinicianId - The clinician ID.
 * @param date - The encounter date.
 * @param visitType - The type of wound care visit.
 * @returns A FHIR Encounter resource.
 */
export function createWoundCareEncounter(
  patientId: string,
  clinicianId: string,
  date: string,
  visitType: string
): Encounter {
  return {
    resourceType: 'Encounter',
    status: 'finished',
    class: {
      system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
      code: 'AMB',
      display: 'ambulatory',
    },
    type: [
      {
        coding: [{ system: SNOMED_SYSTEM, code: '385949008', display: 'Wound care management' }],
        text: visitType,
      },
    ],
    subject: { reference: `Patient/${patientId}` },
    participant: [
      {
        individual: { reference: `Practitioner/${clinicianId}` },
      },
    ],
    period: { start: date, end: date },
  };
}

/**
 * Creates FHIR Observation resources for vital signs.
 * @param vitals - The vital signs data.
 * @param patientId - The patient ID.
 * @param date - The observation date.
 * @returns An array of FHIR Observation resources.
 */
export function createVitalSignObservations(vitals: VitalSigns, patientId: string, date: string): Observation[] {
  const patientRef: Reference<Patient> = { reference: `Patient/${patientId}` };
  const observations: Observation[] = [];

  const addVital = (code: string, display: string, value: number, unit: string, unitCode: string): void => {
    observations.push({
      resourceType: 'Observation',
      status: 'final',
      category: [
        {
          coding: [
            {
              system: 'http://terminology.hl7.org/CodeSystem/observation-category',
              code: 'vital-signs',
            },
          ],
        },
      ],
      code: { coding: [{ system: LOINC_SYSTEM, code, display }] },
      subject: patientRef,
      effectiveDateTime: date,
      valueQuantity: { value, unit, system: 'http://unitsofmeasure.org', code: unitCode },
    });
  };

  addVital('85354-9', 'Blood pressure panel', vitals.bloodPressureSystolic, 'mmHg', 'mm[Hg]');
  addVital('8867-4', 'Heart rate', vitals.heartRate, 'beats/minute', '/min');
  addVital('8310-5', 'Body temperature', vitals.temperature, '°F', '[degF]');
  addVital('9279-1', 'Respiratory rate', vitals.respiratoryRate, 'breaths/minute', '/min');
  addVital('2708-6', 'Oxygen saturation', vitals.oxygenSaturation, '%', '%');

  if (vitals.bloodGlucose !== undefined) {
    addVital('2339-0', 'Glucose', vitals.bloodGlucose, 'mg/dL', 'mg/dL');
  }

  return observations;
}

/**
 * Creates a FHIR CarePlan for wound treatment.
 * @param plan - The wound treatment plan data.
 * @returns A FHIR CarePlan resource.
 */
export function createWoundCarePlan(plan: WoundTreatmentPlan): CarePlan {
  const activities: CarePlan['activity'] = [];

  // Wound cleansing
  activities.push({
    detail: {
      kind: 'ServiceRequest',
      code: { text: `Wound cleansing: ${plan.cleansingMethod} with ${plan.cleansingSolution}` },
      status: 'scheduled',
      description: `Cleanse wound using ${plan.cleansingMethod} with ${plan.cleansingSolution}`,
    },
  });

  // Dressing
  activities.push({
    detail: {
      kind: 'ServiceRequest',
      code: { text: `Primary dressing: ${plan.primaryDressing} (${plan.primaryDressingSize})` },
      status: 'scheduled',
      description: `Apply ${plan.primaryDressing} ${plan.primaryDressingSize}. Change ${plan.dressingChangeFrequency}.`,
    },
  });

  if (plan.secondaryDressing) {
    activities.push({
      detail: {
        kind: 'ServiceRequest',
        code: { text: `Secondary dressing: ${plan.secondaryDressing}` },
        status: 'scheduled',
      },
    });
  }

  // Debridement
  if (plan.debridement) {
    activities.push({
      detail: {
        kind: 'ServiceRequest',
        code: { text: `Debridement: ${plan.debridement.type}` },
        status: 'scheduled',
        description: `${plan.debridement.type} debridement. Amount: ${plan.debridement.amount}. Tissue removed: ${plan.debridement.tissueRemoved}`,
      },
    });
  }

  // Advanced therapies
  if (plan.advancedTherapies) {
    for (const therapy of plan.advancedTherapies) {
      activities.push({
        detail: {
          kind: 'ServiceRequest',
          code: { text: therapy },
          status: 'scheduled',
        },
      });
    }
  }

  return {
    resourceType: 'CarePlan',
    status: 'active',
    intent: 'plan',
    category: [
      {
        coding: [{ system: SNOMED_SYSTEM, code: '385949008', display: 'Wound care management' }],
      },
    ],
    subject: { reference: `Patient/${plan.patientId}` },
    created: plan.date,
    activity: activities,
  };
}

/**
 * Creates FHIR Goal resources from treatment plan goals.
 * @param plan - The wound treatment plan data.
 * @param goalType - Whether to create short-term or long-term goals.
 * @returns An array of FHIR Goal resources.
 */
export function createWoundGoals(
  plan: WoundTreatmentPlan,
  goalType: 'short-term' | 'long-term'
): Goal[] {
  const goals = goalType === 'short-term' ? plan.shortTermGoals : plan.longTermGoals;
  const category: CodeableConcept = {
    coding: [
      {
        system: 'http://terminology.hl7.org/CodeSystem/goal-category',
        code: 'physiotherapy',
        display: 'Physiotherapy',
      },
    ],
    text: goalType === 'short-term' ? 'Short-term (1-2 weeks)' : 'Long-term (4-12 weeks)',
  };

  return goals.map((description) => ({
    resourceType: 'Goal' as const,
    lifecycleStatus: 'active' as const,
    category: [category],
    description: { text: description },
    subject: { reference: `Patient/${plan.patientId}` },
    startDate: plan.date,
  }));
}

/**
 * Calculates surface area from length and width (elliptical approximation).
 * @param lengthCm - The wound length in centimeters.
 * @param widthCm - The wound width in centimeters.
 * @returns The calculated surface area in square centimeters.
 */
export function calculateSurfaceArea(lengthCm: number, widthCm: number): number {
  return Math.round(lengthCm * widthCm * Math.PI * 0.25 * 100) / 100;
}

/**
 * Calculates percentage reduction in surface area between two measurements.
 * @param initial - The initial surface area.
 * @param current - The current surface area.
 * @returns The percentage reduction.
 */
export function calculatePercentReduction(initial: number, current: number): number {
  if (initial === 0) {
    return 0;
  }
  return Math.round(((initial - current) / initial) * 100 * 10) / 10;
}

/**
 * Builds healing trajectory data points from a series of measurements.
 * @param measurements - The wound measurement history.
 * @returns An array of healing data points with percent reduction.
 */
export function buildHealingTrajectory(measurements: WoundMeasurement[]): HealingDataPoint[] {
  if (measurements.length === 0) {
    return [];
  }

  const sorted = [...measurements].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const initialArea = sorted[0].surfaceAreaCm2;

  return sorted.map((m) => ({
    date: m.date,
    surfaceAreaCm2: m.surfaceAreaCm2,
    percentReduction: calculatePercentReduction(initialArea, m.surfaceAreaCm2),
  }));
}

/**
 * Evaluates infection risk based on infection assessment data.
 * Returns the number of positive infection signs.
 * @param data - The infection assessment data.
 * @returns The count of positive infection signs.
 */
export function countInfectionSigns(data: InfectionAssessmentData): number {
  const signs = [
    data.increasedWarmth,
    data.increasedErythema,
    data.increasedPain,
    data.increasedSwelling,
    data.purulentDrainage,
    data.delayedHealing,
    data.friableGranulation,
    data.foulOdor,
    data.fever,
  ];
  return signs.filter(Boolean).length;
}

/**
 * Generates clinical decision support alerts for a wound assessment.
 * @param summary - The wound summary data.
 * @param infectionData - Optional infection assessment data.
 * @returns An array of wound alerts.
 */
export function generateAlerts(
  summary: WoundSummary,
  infectionData?: InfectionAssessmentData
): WoundAlert[] {
  const alerts: WoundAlert[] = [];

  // Stalled healing: less than 30% reduction in 4 weeks
  if (summary.healingStatus === 'stalled') {
    alerts.push({
      type: 'stalled-healing',
      severity: 'warning',
      woundId: summary.id,
      message: `Wound has not achieved 30% reduction in 4 weeks. Current reduction: ${summary.percentReduction}%`,
      date: summary.onset,
    });
  }

  // Deteriorating wound
  if (summary.healingStatus === 'deteriorating') {
    alerts.push({
      type: 'deteriorating',
      severity: 'critical',
      woundId: summary.id,
      message: `Wound is deteriorating. Surface area has increased.`,
      date: summary.onset,
    });
  }

  // Infection risk
  if (infectionData) {
    const signCount = countInfectionSigns(infectionData);
    if (signCount >= 3) {
      alerts.push({
        type: 'infection-risk',
        severity: signCount >= 5 ? 'critical' : 'warning',
        woundId: summary.id,
        message: `${signCount} infection signs present. Consider wound culture and antibiotic therapy.`,
        date: summary.onset,
      });
    }
  }

  return alerts;
}

/**
 * Validates that wound bed composition percentages sum to 100%.
 * @param composition - The wound bed composition to validate.
 * @returns True if the percentages sum to 100%.
 */
export function validateBedComposition(composition: WoundBedComposition): boolean {
  const total =
    composition.granulation + composition.epithelial + composition.slough + composition.eschar + composition.boneOrTendon;
  return Math.abs(total - 100) < 0.01;
}

/**
 * Gets the display string for a wound summary (e.g., "Pressure Injury - Left Sacrum").
 * @param summary - The wound summary data.
 * @returns A human-readable display string.
 */
export function getWoundDisplayString(summary: WoundSummary): string {
  const classDisplay: Record<string, string> = {
    'pressure-injury': 'Pressure Injury',
    'diabetic-ulcer': 'Diabetic Ulcer',
    'venous-ulcer': 'Venous Ulcer',
    'arterial-ulcer': 'Arterial Ulcer',
    'surgical-wound': 'Surgical Wound',
    'traumatic-wound': 'Traumatic Wound',
    burn: 'Burn',
    'skin-tear': 'Skin Tear',
    other: 'Wound',
  };

  const lateralityDisplay: Record<string, string> = {
    left: 'Left',
    right: 'Right',
    bilateral: 'Bilateral',
    midline: '',
  };

  const parts = [classDisplay[summary.classification] || 'Wound'];
  if (summary.laterality) {
    const lat = lateralityDisplay[summary.laterality];
    if (lat) {
      parts.push(lat);
    }
  }
  parts.push(summary.location);

  return parts.join(' - ');
}
