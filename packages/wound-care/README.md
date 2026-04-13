# Medplum Wound Care

Wound care dashboard and clinical assessment components for the Medplum platform. Provides FHIR-native React components for comprehensive wound assessment, treatment planning, progress documentation, and outcomes tracking.

## Installation

```bash
npm install @medplum/wound-care
```

## Usage

```typescript
import {
  WoundCareDashboard,
  WoundAssessmentForm,
  WoundList,
  ProgressNote,
  TreatmentPlan,
} from '@medplum/wound-care';
```

## Features

- **Wound Assessment** — Full wound assessment forms with measurements, wound bed composition, exudate, periwound skin, and infection assessment
- **Body Map** — Anatomical body map for wound location selection
- **Progress Notes** — SOAP-format clinical progress notes with automatic wound comparison
- **Treatment Planning** — Evidence-based treatment plans with short/long-term goals
- **Healing Trajectory** — Visual tracking of wound healing progress over time
- **Vascular & Nutritional Assessment** — Specialized assessments for healing factors
- **FHIR Native** — All data stored as standard FHIR resources (Condition, Observation, CarePlan, Goal)

## License

Apache 2.0. Copyright Orangebot, Inc. and Medplum contributors.
