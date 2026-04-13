// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { BodySiteEntry } from './types';

/**
 * SNOMED CT code system URI for wound-related coded values.
 */
export const SNOMED_SYSTEM = 'http://snomed.info/sct';

/**
 * LOINC code system URI for observations.
 */
export const LOINC_SYSTEM = 'http://loinc.org';

/**
 * Wound classification codes mapped to SNOMED CT.
 */
export const WOUND_CLASSIFICATION_CODES: Record<string, { code: string; display: string }> = {
  'pressure-injury': { code: '420226006', display: 'Pressure ulcer' },
  'diabetic-ulcer': { code: '421631001', display: 'Diabetic foot ulcer' },
  'venous-ulcer': { code: '404223003', display: 'Venous leg ulcer' },
  'arterial-ulcer': { code: '238792006', display: 'Arterial ulcer' },
  'surgical-wound': { code: '262562005', display: 'Surgical wound' },
  'traumatic-wound': { code: '125670008', display: 'Traumatic wound' },
  burn: { code: '125666000', display: 'Burn injury' },
  'skin-tear': { code: '283545005', display: 'Skin tear' },
  other: { code: '13954005', display: 'Wound' },
};

/**
 * Pressure injury stage codes (NPUAP).
 */
export const PRESSURE_INJURY_STAGE_CODES: Record<string, { code: string; display: string }> = {
  'stage-1': { code: '421076008', display: 'Stage 1 pressure ulcer' },
  'stage-2': { code: '420324007', display: 'Stage 2 pressure ulcer' },
  'stage-3': { code: '421927004', display: 'Stage 3 pressure ulcer' },
  'stage-4': { code: '420597008', display: 'Stage 4 pressure ulcer' },
  unstageable: { code: '421594008', display: 'Unstageable pressure ulcer' },
  'deep-tissue-injury': { code: '723071003', display: 'Deep tissue pressure injury' },
};

/**
 * LOINC observation codes for wound measurements and characteristics.
 */
export const WOUND_OBSERVATION_CODES = {
  woundLength: { code: '39126-8', display: 'Wound length' },
  woundWidth: { code: '39125-0', display: 'Wound width' },
  woundDepth: { code: '39127-6', display: 'Wound depth' },
  woundArea: { code: '89257-1', display: 'Wound area' },
  woundBedGranulation: { code: '72371-8', display: 'Wound bed granulation tissue area' },
  woundBedEpithelial: { code: '72370-0', display: 'Wound bed epithelial tissue area' },
  woundBedSlough: { code: '72369-2', display: 'Wound bed slough area' },
  woundBedEschar: { code: '72368-4', display: 'Wound bed eschar area' },
  exudateAmount: { code: '39116-9', display: 'Wound drainage amount' },
  exudateType: { code: '72288-4', display: 'Wound drainage appearance' },
  painScore: { code: '72514-3', display: 'Pain severity - 0-10 verbal numeric rating' },
  undermining: { code: '72296-7', display: 'Wound undermining' },
  tunneling: { code: '72295-9', display: 'Wound tunneling' },
  woundEdge: { code: '72304-9', display: 'Wound edge description' },
  periwoundSkin: { code: '72301-5', display: 'Periwound skin assessment' },
  odor: { code: '72289-2', display: 'Wound odor' },
} as const;

/**
 * Common body site locations with SNOMED codes for wound documentation.
 */
export const BODY_SITES: BodySiteEntry[] = [
  // Head & Neck
  { code: '302548004', display: 'Scalp', region: 'Head & Neck' },
  { code: '89545001', display: 'Face', region: 'Head & Neck' },
  { code: '45048000', display: 'Neck', region: 'Head & Neck' },
  { code: '421235005', display: 'Occiput', region: 'Head & Neck' },
  // Trunk
  { code: '51185008', display: 'Chest', region: 'Trunk' },
  { code: '818983003', display: 'Abdomen', region: 'Trunk' },
  { code: '77568009', display: 'Back', region: 'Trunk' },
  { code: '76552005', display: 'Sacrum', region: 'Trunk' },
  { code: '46862004', display: 'Buttock', region: 'Trunk' },
  // Upper Extremity
  { code: '16982005', display: 'Shoulder', region: 'Upper Extremity' },
  { code: '40983000', display: 'Upper arm', region: 'Upper Extremity' },
  { code: '76248009', display: 'Elbow', region: 'Upper Extremity' },
  { code: '14975008', display: 'Forearm', region: 'Upper Extremity' },
  { code: '8205005', display: 'Wrist', region: 'Upper Extremity' },
  { code: '85562004', display: 'Hand', region: 'Upper Extremity' },
  { code: '7569003', display: 'Finger', region: 'Upper Extremity' },
  // Lower Extremity
  { code: '24136001', display: 'Hip', region: 'Lower Extremity' },
  { code: '68367000', display: 'Thigh', region: 'Lower Extremity' },
  { code: '72696002', display: 'Knee', region: 'Lower Extremity' },
  { code: '30021000', display: 'Lower leg', region: 'Lower Extremity' },
  { code: '344001', display: 'Ankle', region: 'Lower Extremity' },
  { code: '56459004', display: 'Foot', region: 'Lower Extremity' },
  { code: '302547009', display: 'Heel', region: 'Lower Extremity' },
  { code: '29707007', display: 'Toe', region: 'Lower Extremity' },
  // Foot specifics (common wound locations)
  { code: '67169006', display: 'First metatarsal head', region: 'Foot' },
  { code: '396730001', display: 'Plantar surface of foot', region: 'Foot' },
  { code: '81745001', display: 'Dorsum of foot', region: 'Foot' },
  { code: '76784001', display: 'Lateral malleolus', region: 'Lower Extremity' },
  { code: '113226009', display: 'Medial malleolus', region: 'Lower Extremity' },
  { code: '362804005', display: 'Greater trochanter', region: 'Lower Extremity' },
  { code: '122494005', display: 'Ischial tuberosity', region: 'Trunk' },
];

/**
 * Exudate amount display labels.
 */
export const EXUDATE_AMOUNT_LABELS: Record<string, string> = {
  none: 'None',
  scant: 'Scant',
  small: 'Small',
  moderate: 'Moderate',
  large: 'Large',
  copious: 'Copious',
};

/**
 * Exudate type display labels.
 */
export const EXUDATE_TYPE_LABELS: Record<string, string> = {
  serous: 'Serous',
  serosanguineous: 'Serosanguineous',
  sanguineous: 'Sanguineous',
  purulent: 'Purulent',
  other: 'Other',
};

/**
 * Healing status display labels and associated colors.
 */
export const HEALING_STATUS_DISPLAY: Record<string, { label: string; color: string }> = {
  'healing-appropriately': { label: 'Healing Appropriately', color: '#2e7d32' },
  stalled: { label: 'Stalled', color: '#ed6c02' },
  deteriorating: { label: 'Deteriorating', color: '#d32f2f' },
  healed: { label: 'Healed', color: '#1976d2' },
};

/**
 * Wound classification display labels.
 */
export const WOUND_CLASSIFICATION_LABELS: Record<string, string> = {
  'pressure-injury': 'Pressure Injury',
  'diabetic-ulcer': 'Diabetic Ulcer',
  'venous-ulcer': 'Venous Ulcer',
  'arterial-ulcer': 'Arterial Ulcer',
  'surgical-wound': 'Surgical Wound',
  'traumatic-wound': 'Traumatic Wound',
  burn: 'Burn',
  'skin-tear': 'Skin Tear',
  other: 'Other',
};

/**
 * Colors for wound bed tissue types in composition charts.
 */
export const WOUND_BED_COLORS: Record<string, string> = {
  granulation: '#e53935',
  epithelial: '#f48fb1',
  slough: '#fdd835',
  eschar: '#212121',
  boneOrTendon: '#9e9e9e',
};

/**
 * Wound bed tissue type display labels.
 */
export const WOUND_BED_LABELS: Record<string, string> = {
  granulation: 'Granulation (Red)',
  epithelial: 'Epithelial (Pink)',
  slough: 'Slough (Yellow)',
  eschar: 'Eschar (Black)',
  boneOrTendon: 'Bone/Tendon/Muscle',
};

/**
 * Laterality display labels.
 */
export const LATERALITY_LABELS: Record<string, string> = {
  left: 'Left',
  right: 'Right',
  bilateral: 'Bilateral',
  midline: 'Midline',
};

/**
 * Stalled healing threshold: percentage reduction expected in 4 weeks.
 * Alert triggers if wound has not reduced by this percentage.
 */
export const STALLED_HEALING_THRESHOLD_PERCENT = 30;

/**
 * Stalled healing threshold: number of weeks to evaluate.
 */
export const STALLED_HEALING_THRESHOLD_WEEKS = 4;

/**
 * Default follow-up interval in days for wound care visits.
 */
export const DEFAULT_FOLLOWUP_INTERVAL_DAYS = 7;

/**
 * Infection risk signs — number of positive signs that trigger an alert.
 */
export const INFECTION_ALERT_SIGN_THRESHOLD = 3;
