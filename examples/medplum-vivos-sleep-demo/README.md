# Vivos Sleep Apnea - Hiive Care EHR Demo

A demo EHR application built on [Medplum](https://www.medplum.com) for **Vivos** sleep apnea practices. This showcases how Hiive Care can replace Greenway EHR with a modern, FHIR-native platform.

## Demo Features

### 1. Patient Registration & Intake
- Full patient demographics, contact info, emergency contacts
- Insurance information with subscriber relationship handling
- Medical history with sleep-specific questions (prior sleep studies, AHI scores, CPAP usage)
- Consent and acknowledgment

### 2. Sleep Apnea Screening (STOP-BANG + Epworth)
- Validated STOP-BANG screening questionnaire for OSA risk
- Epworth Sleepiness Scale for daytime sleepiness assessment
- Sleep symptom inventory (morning headaches, bruxism, dry mouth, gasping)
- Treatment goals and referral tracking

### 3. Patient Chart
- Patient demographics summary
- Clinical observations (AHI scores, BMI, Epworth scores)
- Conditions (OSA diagnosis with severity)
- Appointment history
- Care plans (e.g., 12-month Vivos DNA appliance treatment plan)

### 4. Scheduling
- Calendar-based appointment booking
- Visit reason selection (sleep apnea evaluation, follow-up, oral appliance fitting, treatment review)
- Time slot selection with practitioner view

### Sample Data
The demo includes 4 sample patients representing real Vivos use cases:
- **Robert Martinez** — Severe OSA (AHI 38), CPAP user with poor compliance, candidate for Vivos
- **Linda Johnson** — Moderate OSA (AHI 22), CPAP-intolerant, interested in oral appliance therapy
- **James Thompson** — Severe OSA in active Vivos DNA treatment (month 4/12), AHI improved from 45→18
- **Emily Young** — Pediatric patient (age 11), moderate OSA, candidate for guided jaw growth

---

## Quick Start

### Prerequisites
- Node.js 22+
- A running Medplum server (local via Docker or cloud at api.medplum.com)

### Option A: Local Medplum Server (Recommended for Demo)

1. **Start the full Medplum stack** from the repo root:
   ```bash
   docker compose -f docker-compose.full-stack.yml up -d
   ```
   This gives you: PostgreSQL, Redis, Medplum Server (port 8103), and Medplum App (port 3000).

   Default login: `admin@example.com` / `medplum_admin`

2. **Install and run this demo:**
   ```bash
   cd examples/medplum-vivos-sleep-demo
   npm install
   npm run dev
   ```
   The demo app runs on `http://localhost:3001`.

3. **Sign in** with the admin credentials above.

4. **Load the data** (in order):
   - Go to **Setup → Upload Core Data** and click upload
   - Go to **Setup → Upload Questionnaires** and click upload
   - Go to **Setup → Upload Sample Patients** and click upload

5. **Demo the workflows:**
   - **Patient Registration:** Click "New Patient Intake" in the sidebar
   - **Sleep Assessment:** Click "Sleep Assessment" for the STOP-BANG screening
   - **Patient Chart:** Click "All Patients" → click any patient name
   - **Scheduling:** Click "Appointments" to book an appointment

### Option B: Medplum Cloud

1. [Register a Medplum project](https://app.medplum.com/register)
2. Update `.env` to point to `https://api.medplum.com`
3. Follow steps 2-5 above

---

## Demo Script Suggestions

For the Vivos meeting, here's a recommended flow:

1. **Open with patient list** — show the clean, searchable patient registry
2. **Click into Robert Martinez** — show the patient chart with AHI score of 38, CPAP compliance issues, hypertension comorbidity
3. **Show James Thompson** — demonstrate treatment progress tracking (AHI improved 45 → 18 in 4 months with Vivos DNA)
4. **Register a new patient** — walk through the intake form showing insurance capture, medical history, sleep study history, CPAP issues
5. **Run a sleep assessment** — complete the STOP-BANG questionnaire to show clinical screening
6. **Book an appointment** — demonstrate the calendar-based scheduling
7. **Discuss extensibility** — all data is FHIR R4, can integrate with any system, prior auth automation via TigerAuth

---

## Project Structure

```
medplum-vivos-sleep-demo/
├── data/
│   ├── core/
│   │   ├── valuesets.json                         # US States ValueSet
│   │   ├── vivos-sleep-intake-questionnaire.json  # Patient intake form
│   │   └── vivos-sleep-assessment.json            # STOP-BANG + Epworth screening
│   └── example/
│       └── example-data.json                      # Sample patients, conditions, observations
├── src/
│   ├── App.tsx                                    # Main app with routing
│   ├── main.tsx                                   # Entry point
│   ├── config.ts                                  # Environment config
│   ├── Questionnaire.context.tsx                  # React context for intake form
│   ├── pages/
│   │   ├── LandingPage.tsx                        # Welcome / sign-in page
│   │   ├── SignInPage.tsx                          # Authentication
│   │   ├── SearchPage.tsx                          # Patient/resource search
│   │   ├── PatientPage.tsx                         # Patient chart layout
│   │   ├── IntakeFormPage.tsx                      # Questionnaire form renderer
│   │   ├── IntakeResponsePage.tsx                  # View submitted form
│   │   ├── SchedulePage.tsx                        # Appointment booking
│   │   ├── ResourcePage.tsx                        # Generic FHIR resource viewer
│   │   └── UploadDataPage.tsx                      # Seed data upload
│   └── components/
│       ├── Loading.tsx
│       ├── PatientActions.tsx                      # View intake form button
│       ├── PatientDetails.tsx                      # Tabbed patient detail view
│       ├── PatientObservations.tsx                 # Clinical data table
│       └── PatientAppointments.tsx                 # Appointment history table
├── package.json
├── vite.config.ts
└── tsconfig.json
```
