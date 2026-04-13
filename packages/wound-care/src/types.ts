// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

/**
 * Wound classification types matching clinical terminology.
 */
export type WoundClassification =
  | 'pressure-injury'
  | 'diabetic-ulcer'
  | 'venous-ulcer'
  | 'arterial-ulcer'
  | 'surgical-wound'
  | 'traumatic-wound'
  | 'burn'
  | 'skin-tear'
  | 'other';

/**
 * Pressure injury staging per NPUAP classification.
 */
export type PressureInjuryStage = 'stage-1' | 'stage-2' | 'stage-3' | 'stage-4' | 'unstageable' | 'deep-tissue-injury';

/**
 * Diabetic ulcer sub-classification.
 */
export type DiabeticUlcerType = 'neuropathic' | 'ischemic' | 'neuroischemic';

/**
 * Burn degree classification.
 */
export type BurnDegree = 'first' | 'second' | 'third' | 'fourth';

/**
 * Wound laterality.
 */
export type Laterality = 'left' | 'right' | 'bilateral' | 'midline';

/**
 * Exudate amount categories.
 */
export type ExudateAmount = 'none' | 'scant' | 'small' | 'moderate' | 'large' | 'copious';

/**
 * Exudate type categories.
 */
export type ExudateType = 'serous' | 'serosanguineous' | 'sanguineous' | 'purulent' | 'other';

/**
 * Wound edge descriptions.
 */
export type WoundEdge = 'attached' | 'not-attached' | 'rolled-under' | 'callused' | 'fibrotic' | 'macerated';

/**
 * Periwound skin conditions.
 */
export type PeriwoundCondition =
  | 'intact'
  | 'macerated'
  | 'erythema'
  | 'indurated'
  | 'edema'
  | 'warm'
  | 'cool'
  | 'hemosiderin-staining'
  | 'cyanotic';

/**
 * Wound odor levels.
 */
export type WoundOdor = 'none' | 'faint' | 'moderate' | 'strong';

/**
 * Pain character descriptors.
 */
export type PainCharacter = 'sharp' | 'dull' | 'burning' | 'throbbing';

/**
 * Pain timing descriptors.
 */
export type PainTiming = 'constant' | 'intermittent';

/**
 * Wound healing status categories.
 */
export type HealingStatus = 'healing-appropriately' | 'stalled' | 'deteriorating' | 'healed';

/**
 * Debridement method types.
 */
export type DebridementType = 'sharp-surgical' | 'enzymatic' | 'autolytic' | 'mechanical' | 'biological';

/**
 * Visit type for wound care encounters.
 */
export type VisitType = 'initial-evaluation' | 'follow-up' | 're-evaluation' | 'discharge';

/**
 * Mobility status levels.
 */
export type MobilityStatus = 'ambulatory' | 'wheelchair' | 'bedbound';

/**
 * Pulse assessment result.
 */
export type PulseAssessment = 'present' | 'diminished' | 'absent';

/**
 * Wound measurement at a point in time.
 */
export interface WoundMeasurement {
  readonly date: string;
  readonly lengthCm: number;
  readonly widthCm: number;
  readonly depthCm: number;
  readonly surfaceAreaCm2: number;
  readonly undermining?: readonly UnderminingEntry[];
  readonly tunneling?: readonly TunnelingEntry[];
}

/**
 * Undermining measurement from one clock position to another.
 */
export interface UnderminingEntry {
  readonly fromClock: number;
  readonly toClock: number;
  readonly depthCm: number;
}

/**
 * Tunneling measurement at a clock position.
 */
export interface TunnelingEntry {
  readonly clockPosition: number;
  readonly lengthCm: number;
}

/**
 * Wound bed tissue composition (must sum to 100%).
 */
export interface WoundBedComposition {
  readonly granulation: number;
  readonly epithelial: number;
  readonly slough: number;
  readonly eschar: number;
  readonly boneOrTendon: number;
}

/**
 * Pain assessment data.
 */
export interface PainAssessmentData {
  readonly score: number;
  readonly character: PainCharacter[];
  readonly timing: PainTiming;
  readonly withDressingChanges: boolean;
}

/**
 * Infection assessment signs and symptoms.
 */
export interface InfectionAssessmentData {
  readonly increasedWarmth: boolean;
  readonly increasedErythema: boolean;
  readonly increasedPain: boolean;
  readonly increasedSwelling: boolean;
  readonly purulentDrainage: boolean;
  readonly delayedHealing: boolean;
  readonly friableGranulation: boolean;
  readonly foulOdor: boolean;
  readonly fever: boolean;
  readonly cultureOrdered: boolean;
  readonly cultureDate?: string;
  readonly biofilmSuspected: boolean;
  readonly antibioticTherapy?: string;
}

/**
 * Vascular assessment data.
 */
export interface VascularAssessmentData {
  readonly dorsalisPedis: PulseAssessment;
  readonly posteriorTibial: PulseAssessment;
  readonly capillaryRefillSeconds: number;
  readonly skinTemperature: 'warm' | 'cool' | 'normal';
  readonly ankleBrachialIndex?: number;
  readonly abiDate?: string;
  readonly toePressure?: number;
  readonly toePressureDate?: string;
  readonly dopplerFindings?: string;
  readonly venousInsufficiencySigns: string[];
  readonly compressionTolerance: boolean;
}

/**
 * Nutritional assessment data.
 */
export interface NutritionalAssessmentData {
  readonly recentWeightChange: 'gain' | 'loss' | 'stable';
  readonly albumin?: number;
  readonly albuminDate?: string;
  readonly prealbumin?: number;
  readonly prealbuminDate?: string;
  readonly nutritionalRiskScore?: number;
  readonly dietaryIntakeAdequate: boolean;
  readonly dietitianConsultOrdered: boolean;
}

/**
 * Complete wound assessment containing all clinical data for a single wound.
 */
export interface WoundAssessment {
  readonly woundId: string;
  readonly patientId: string;
  readonly date: string;
  readonly clinicianId: string;
  readonly visitType: VisitType;
  readonly classification: WoundClassification;
  readonly pressureInjuryStage?: PressureInjuryStage;
  readonly diabeticUlcerType?: DiabeticUlcerType;
  readonly burnDegree?: BurnDegree;
  readonly bodysite: string;
  readonly laterality: Laterality;
  readonly measurement: WoundMeasurement;
  readonly bedComposition: WoundBedComposition;
  readonly exudateAmount: ExudateAmount;
  readonly exudateType: ExudateType;
  readonly woundEdges: WoundEdge[];
  readonly periwoundConditions: PeriwoundCondition[];
  readonly odor: WoundOdor;
  readonly pain: PainAssessmentData;
  readonly infection: InfectionAssessmentData;
  readonly healingStatus: HealingStatus;
  readonly notes?: string;
}

/**
 * Treatment plan for a wound.
 */
export interface WoundTreatmentPlan {
  readonly woundId: string;
  readonly patientId: string;
  readonly date: string;
  readonly cleansingMethod: string;
  readonly cleansingSolution: string;
  readonly debridement?: {
    readonly type: DebridementType;
    readonly amount: string;
    readonly tissueRemoved: string;
  };
  readonly primaryDressing: string;
  readonly primaryDressingSize: string;
  readonly secondaryDressing?: string;
  readonly skinProtectant?: string;
  readonly topicalMedications?: string[];
  readonly dressingChangeFrequency: string;
  readonly offloadingDevice?: string;
  readonly compressionTherapy?: {
    readonly type: string;
    readonly mmHg: number;
  };
  readonly advancedTherapies?: string[];
  readonly shortTermGoals: string[];
  readonly longTermGoals: string[];
  readonly nextVisitDate: string;
  readonly nextVisitGoals: string[];
}

/**
 * Progress note entry for a wound care visit.
 */
export interface WoundProgressNote {
  readonly encounterId: string;
  readonly patientId: string;
  readonly date: string;
  readonly clinicianId: string;
  readonly clinicianName: string;
  readonly visitType: VisitType;
  readonly subjective: {
    readonly chiefComplaint: string;
    readonly painLevelChange: string;
    readonly drainageChange: string;
    readonly functionalLimitations: string;
    readonly adherence: {
      readonly dressingChanges: boolean;
      readonly medicationCompliance: boolean;
      readonly nutritionalRecommendations: boolean;
      readonly offloadingCompliance: boolean;
      readonly compressionCompliance: boolean;
    };
    readonly newConcerns: string;
  };
  readonly objective: {
    readonly assessments: WoundAssessment[];
    readonly vitals: VitalSigns;
  };
  readonly assessment: {
    readonly healingStatus: HealingStatus;
    readonly surfaceAreaReduction: number;
    readonly healingFactors: string[];
    readonly diagnoses: string[];
    readonly riskForDelayedHealing: 'low' | 'moderate' | 'high';
    readonly riskForInfection: 'low' | 'moderate' | 'high';
    readonly riskForRecurrence: 'low' | 'moderate' | 'high';
  };
  readonly plan: WoundTreatmentPlan;
}

/**
 * Vital signs recorded during a wound care visit.
 */
export interface VitalSigns {
  readonly bloodPressureSystolic: number;
  readonly bloodPressureDiastolic: number;
  readonly heartRate: number;
  readonly temperature: number;
  readonly respiratoryRate: number;
  readonly oxygenSaturation: number;
  readonly bloodGlucose?: number;
}

/**
 * Body site entry for wound location with display name and SNOMED code.
 */
export interface BodySiteEntry {
  readonly code: string;
  readonly display: string;
  readonly region: string;
}

/**
 * Healing trajectory data point showing wound size over time.
 */
export interface HealingDataPoint {
  readonly date: string;
  readonly surfaceAreaCm2: number;
  readonly percentReduction: number;
}

/**
 * Summary of a wound for dashboard list views.
 */
export interface WoundSummary {
  readonly id: string;
  readonly classification: WoundClassification;
  readonly location: string;
  readonly locationCode?: string;
  readonly laterality?: Laterality;
  readonly onset: string;
  readonly healingStatus: HealingStatus;
  readonly currentLength: number;
  readonly currentWidth: number;
  readonly currentArea: number;
  readonly percentReduction: number;
}

/**
 * Dashboard alert for clinical decision support.
 */
export interface WoundAlert {
  readonly type: 'stalled-healing' | 'infection-risk' | 'overdue-followup' | 'critical-lab' | 'deteriorating';
  readonly severity: 'info' | 'warning' | 'critical';
  readonly woundId: string;
  readonly message: string;
  readonly date: string;
}
