// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

// Types
export type {
  WoundClassification,
  PressureInjuryStage,
  DiabeticUlcerType,
  BurnDegree,
  Laterality,
  ExudateAmount,
  ExudateType,
  WoundEdge,
  PeriwoundCondition,
  WoundOdor,
  PainCharacter,
  PainTiming,
  HealingStatus,
  DebridementType,
  VisitType,
  MobilityStatus,
  PulseAssessment,
  WoundMeasurement,
  UnderminingEntry,
  TunnelingEntry,
  WoundBedComposition,
  PainAssessmentData,
  InfectionAssessmentData,
  VascularAssessmentData,
  NutritionalAssessmentData,
  WoundAssessment,
  WoundTreatmentPlan,
  WoundProgressNote,
  VitalSigns,
  BodySiteEntry,
  HealingDataPoint,
  WoundSummary,
  WoundAlert,
} from './types';

// Constants
export {
  SNOMED_SYSTEM,
  LOINC_SYSTEM,
  WOUND_CLASSIFICATION_CODES,
  PRESSURE_INJURY_STAGE_CODES,
  WOUND_OBSERVATION_CODES,
  BODY_SITES,
  EXUDATE_AMOUNT_LABELS,
  EXUDATE_TYPE_LABELS,
  HEALING_STATUS_DISPLAY,
  WOUND_CLASSIFICATION_LABELS,
  WOUND_BED_COLORS,
  WOUND_BED_LABELS,
  LATERALITY_LABELS,
  STALLED_HEALING_THRESHOLD_PERCENT,
  INFECTION_ALERT_SIGN_THRESHOLD,
} from './constants';

// FHIR Utility Functions
export {
  createWoundCondition,
  createMeasurementObservations,
  createWoundBedObservations,
  createWoundCareEncounter,
  createVitalSignObservations,
  createWoundCarePlan,
  createWoundGoals,
  calculateSurfaceArea,
  calculatePercentReduction,
  buildHealingTrajectory,
  countInfectionSigns,
  generateAlerts,
  validateBedComposition,
  getWoundDisplayString,
} from './fhir-utils';

// Components
export { WoundCareDashboard } from './WoundCareDashboard/WoundCareDashboard';
export type { WoundCareDashboardProps } from './WoundCareDashboard/WoundCareDashboard';

export { WoundAssessmentForm } from './WoundAssessmentForm/WoundAssessmentForm';
export type { WoundAssessmentFormProps } from './WoundAssessmentForm/WoundAssessmentForm';

export { WoundList } from './WoundList/WoundList';
export type { WoundListProps } from './WoundList/WoundList';

export { WoundDetail } from './WoundDetail/WoundDetail';
export type { WoundDetailProps } from './WoundDetail/WoundDetail';

export { WoundMeasurements } from './WoundMeasurements/WoundMeasurements';
export type { WoundMeasurementsProps } from './WoundMeasurements/WoundMeasurements';

export { HealingTrajectory } from './HealingTrajectory/HealingTrajectory';
export type { HealingTrajectoryProps } from './HealingTrajectory/HealingTrajectory';

export { BodyMap } from './BodyMap/BodyMap';
export type { BodyMapProps } from './BodyMap/BodyMap';

export { WoundBedCompositionInput } from './WoundBedComposition/WoundBedComposition';
export type { WoundBedCompositionInputProps } from './WoundBedComposition/WoundBedComposition';

export { PainAssessment } from './PainAssessment/PainAssessment';
export type { PainAssessmentProps } from './PainAssessment/PainAssessment';

export { InfectionAssessment } from './InfectionAssessment/InfectionAssessment';
export type { InfectionAssessmentProps } from './InfectionAssessment/InfectionAssessment';

export { VascularAssessment } from './VascularAssessment/VascularAssessment';
export type { VascularAssessmentProps } from './VascularAssessment/VascularAssessment';

export { NutritionalAssessment } from './NutritionalAssessment/NutritionalAssessment';
export type { NutritionalAssessmentProps } from './NutritionalAssessment/NutritionalAssessment';

export { ProgressNote } from './ProgressNote/ProgressNote';
export type { ProgressNoteProps } from './ProgressNote/ProgressNote';

export { TreatmentPlan } from './TreatmentPlan/TreatmentPlan';
export type { TreatmentPlanProps } from './TreatmentPlan/TreatmentPlan';

// Hooks
export { useWounds, useWoundMeasurements, useWoundAssessment } from './hooks';
