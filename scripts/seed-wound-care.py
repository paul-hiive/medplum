#!/usr/bin/env python3
"""
Seed script that creates FHIR resources on the local Medplum server
based on the Huff, Lina wound care progress note (9/15/2025 encounter).

Creates:
  - Patient (Huff, Lina)
  - Practitioner (Rodriguez, Marco NP)
  - Encounter (9/15/2025 follow-up)
  - Previous Encounter (9/1/2025 follow-up)
  - Conditions (Wound #6 Left Heel Diabetic Ulcer, Wound #7 Sacral Pressure Injury Stage 3)
  - Observations (measurements, wound bed, vitals)
  - Extra encounter diagnoses (Condition resources for ICD-10 codes)
  - CarePlan with wound orders
  - Clinical notes via DocumentReference (SOAP + Progress Note)
"""

import secrets, hashlib, base64, json, urllib.request, urllib.parse, sys

BASE = "http://localhost:8103"
SNOMED = "http://snomed.info/sct"
LOINC = "http://loinc.org"
ICD10 = "http://hl7.org/fhir/sid/icd-10-cm"

# ── Auth ──────────────────────────────────────────────────────────────────────
def get_token():
    verifier = secrets.token_urlsafe(32)
    challenge = base64.urlsafe_b64encode(
        hashlib.sha256(verifier.encode()).digest()
    ).rstrip(b"=").decode()

    login_data = json.dumps({
        "email": "admin@example.com",
        "password": "medplum_admin",
        "codeChallenge": challenge,
        "codeChallengeMethod": "S256",
    }).encode()
    req = urllib.request.Request(
        f"{BASE}/auth/login", data=login_data,
        headers={"Content-Type": "application/json"},
    )
    login_resp = json.loads(urllib.request.urlopen(req).read())

    token_data = urllib.parse.urlencode({
        "grant_type": "authorization_code",
        "code": login_resp["code"],
        "code_verifier": verifier,
    }).encode()
    req2 = urllib.request.Request(
        f"{BASE}/oauth2/token", data=token_data,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    return json.loads(urllib.request.urlopen(req2).read())["access_token"]

def fhir_post(token, resource):
    rt = resource["resourceType"]
    data = json.dumps(resource).encode()
    req = urllib.request.Request(
        f"{BASE}/fhir/R4/{rt}", data=data,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/fhir+json",
        },
    )
    resp = json.loads(urllib.request.urlopen(req).read())
    print(f"  Created {rt}/{resp['id']}")
    return resp

def fhir_put(token, resource, rid):
    rt = resource["resourceType"]
    resource["id"] = rid
    data = json.dumps(resource).encode()
    req = urllib.request.Request(
        f"{BASE}/fhir/R4/{rt}/{rid}", data=data,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/fhir+json",
        },
        method="PUT",
    )
    resp = json.loads(urllib.request.urlopen(req).read())
    print(f"  Updated {rt}/{resp['id']}")
    return resp

# ── Main ──────────────────────────────────────────────────────────────────────
token = get_token()
print("Authenticated.\n")

# ── 1. Patient: Huff, Lina ─────────────────────────────────────────────────
print("Creating Patient...")
patient = fhir_post(token, {
    "resourceType": "Patient",
    "identifier": [{"system": "urn:facility:northside", "value": "M001708888"}],
    "name": [{"given": ["Lina"], "family": "Huff"}],
    "gender": "female",
    "birthDate": "1950-02-15",
})
PID = patient["id"]

# ── 2. Practitioner: Rodriguez, Marco NP ───────────────────────────────────
print("Creating Practitioner...")
practitioner = fhir_post(token, {
    "resourceType": "Practitioner",
    "identifier": [{"system": "http://hl7.org/fhir/sid/us-npi", "value": "1861191926"}],
    "name": [{"given": ["Marco"], "family": "Rodriguez", "suffix": ["NP"]}],
    "qualification": [{
        "code": {
            "coding": [{"system": "http://terminology.hl7.org/CodeSystem/v2-0360", "code": "NP"}],
            "text": "Nurse Practitioner",
        }
    }],
})
PRACT_ID = practitioner["id"]

# ── 3. Encounter: 9/15/2025 follow-up visit ────────────────────────────────
print("Creating Encounter (9/15/2025)...")
encounter = fhir_post(token, {
    "resourceType": "Encounter",
    "status": "finished",
    "class": {
        "system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
        "code": "AMB",
        "display": "ambulatory",
    },
    "type": [{
        "coding": [{"system": SNOMED, "code": "385949008", "display": "Wound care management"}],
        "text": "follow-up",
    }],
    "subject": {"reference": f"Patient/{PID}"},
    "participant": [{"individual": {"reference": f"Practitioner/{PRACT_ID}"}}],
    "period": {"start": "2025-09-15", "end": "2025-09-15"},
    "reasonCode": [
        {"coding": [{"system": ICD10, "code": "E11.621", "display": "Type 2 diabetes mellitus with foot ulcer"}]},
        {"coding": [{"system": ICD10, "code": "L97.429", "display": "Non-pressure chronic ulcer of left heel and midfoot with unspecified severity"}]},
        {"coding": [{"system": ICD10, "code": "L89.153", "display": "Pressure ulcer of sacral region, stage 3"}]},
    ],
})
ENC_ID = encounter["id"]

# ── 4. Previous encounter: 9/1/2025 ────────────────────────────────────────
print("Creating Encounter (9/1/2025)...")
prev_encounter = fhir_post(token, {
    "resourceType": "Encounter",
    "status": "finished",
    "class": {
        "system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
        "code": "AMB",
        "display": "ambulatory",
    },
    "type": [{
        "coding": [{"system": SNOMED, "code": "385949008", "display": "Wound care management"}],
        "text": "follow-up",
    }],
    "subject": {"reference": f"Patient/{PID}"},
    "participant": [{"individual": {"reference": f"Practitioner/{PRACT_ID}"}}],
    "period": {"start": "2025-09-01", "end": "2025-09-01"},
})
PREV_ENC_ID = prev_encounter["id"]

# ── 5. Conditions ──────────────────────────────────────────────────────────
print("Creating Wound Conditions...")

# Wound #6 - Left Heel Diabetic Ulcer (Wagner Grade 3)
wound6 = fhir_post(token, {
    "resourceType": "Condition",
    "identifier": [{"system": "urn:wound-id", "value": "wound-6"}],
    "clinicalStatus": {
        "coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical", "code": "active"}]
    },
    "verificationStatus": {
        "coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-ver-status", "code": "confirmed"}]
    },
    "category": [
        {"coding": [{"system": SNOMED, "code": "416462003", "display": "Wound"}]}
    ],
    "severity": {
        "coding": [{"system": SNOMED, "code": "24484000", "display": "Severe"}],
        "text": "Wagner Grade 3",
    },
    "code": {
        "coding": [{"system": SNOMED, "code": "280137006", "display": "Diabetic foot ulcer"}],
        "text": "Diabetic Ulcer - Wagner Grade 3",
    },
    "bodySite": [{
        "coding": [{"system": SNOMED, "code": "76853006", "display": "Heel"}],
        "text": "Left Heel",
    }],
    "subject": {"reference": f"Patient/{PID}"},
    "encounter": {"reference": f"Encounter/{ENC_ID}"},
    "onsetDateTime": "2025-02-22",
    "recorder": {"reference": f"Practitioner/{PRACT_ID}"},
    "note": [{"text": "Initial visit 02/22/2025. Wagner Grade 3 diabetic ulcer. Hypergranulation noted."}],
})
W6_ID = wound6["id"]

# Wound #7 - Sacral Pressure Injury Stage 3
wound7 = fhir_post(token, {
    "resourceType": "Condition",
    "identifier": [{"system": "urn:wound-id", "value": "wound-7"}],
    "clinicalStatus": {
        "coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical", "code": "active"}]
    },
    "verificationStatus": {
        "coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-ver-status", "code": "confirmed"}]
    },
    "category": [
        {"coding": [{"system": SNOMED, "code": "416462003", "display": "Wound"}]}
    ],
    "severity": {
        "coding": [{"system": SNOMED, "code": "24484000", "display": "Severe"}],
        "text": "Stage 3",
    },
    "code": {
        "coding": [{"system": SNOMED, "code": "1163215007", "display": "Pressure injury"}],
        "text": "Pressure Injury - Stage 3",
    },
    "bodySite": [{
        "coding": [{"system": SNOMED, "code": "54735007", "display": "Sacral region"}],
        "text": "Sacral",
    }],
    "subject": {"reference": f"Patient/{PID}"},
    "encounter": {"reference": f"Encounter/{ENC_ID}"},
    "onsetDateTime": "2025-02-22",
    "recorder": {"reference": f"Practitioner/{PRACT_ID}"},
    "note": [{"text": "Stage 3 pressure injury sacral region. Improving."}],
})
W7_ID = wound7["id"]

# ── 6. Encounter Diagnoses (ICD-10 Conditions) ────────────────────────────
print("Creating Encounter Diagnoses...")
icd10_codes = [
    ("E11.621", "Type 2 diabetes mellitus with foot ulcer"),
    ("L97.429", "Non-pressure chronic ulcer of left heel and midfoot with unspecified severity"),
    ("M86.171", "Other acute osteomyelitis, right ankle and foot"),
    ("Z16.12", "Extended spectrum beta lactamase (ESBL) resistance"),
    ("E11.40", "Type 2 diabetes mellitus with diabetic neuropathy, unspecified"),
    ("E11.69", "Type 2 diabetes mellitus with other specified complication"),
    ("E66.01", "Morbid (severe) obesity due to excess calories"),
    ("I73.9", "Peripheral vascular disease, unspecified"),
    ("I89.0", "Lymphedema, not elsewhere classified"),
    ("F33.9", "Major depressive disorder, recurrent, unspecified"),
    ("M62.81", "Muscle weakness (generalized)"),
    ("A49.02", "Methicillin resistant Staphylococcus aureus infection, unspecified site"),
    ("Z89.422", "Acquired absence of other left toe(s)"),
    ("L89.153", "Pressure ulcer of sacral region, stage 3"),
]
for code, display in icd10_codes:
    fhir_post(token, {
        "resourceType": "Condition",
        "clinicalStatus": {
            "coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-clinical", "code": "active"}]
        },
        "category": [
            {"coding": [{"system": "http://terminology.hl7.org/CodeSystem/condition-category", "code": "encounter-diagnosis"}]}
        ],
        "code": {"coding": [{"system": ICD10, "code": code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
    })

# ── 7. Vitals (9/15/2025) ─────────────────────────────────────────────────
print("Creating Vital Signs...")
vitals_data = [
    ("8302-2", "Body height", 165.1, "cm", "cm"),
    ("29463-7", "Body weight", 93.26, "kg", "kg"),
    ("39156-5", "BMI", 34.2, "kg/m2", "kg/m2"),
    ("8310-5", "Body temperature", 36.67, "Cel", "Cel"),
    ("8867-4", "Heart rate", 64, "/min", "/min"),
    ("9279-1", "Respiratory rate", 19, "/min", "/min"),
    ("85354-9", "Blood pressure systolic", 114, "mmHg", "mm[Hg]"),
    ("8462-4", "Blood pressure diastolic", 68, "mmHg", "mm[Hg]"),
]
for loinc_code, display, value, unit, unit_code in vitals_data:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "category": [{"coding": [{"system": "http://terminology.hl7.org/CodeSystem/observation-category", "code": "vital-signs"}]}],
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
        "effectiveDateTime": "2025-09-15",
        "valueQuantity": {"value": value, "unit": unit, "system": "http://unitsofmeasure.org", "code": unit_code},
    })

# ── 8. Wound #6 Measurements (9/15/2025 – current encounter) ──────────────
print("Creating Wound #6 Measurements (9/15)...")
w6_measurements_current = [
    ("39126-8", "Body height --length", 3.1, "cm"),   # length
    ("39125-0", "Body height --width", 3.2, "cm"),     # width
    ("44964-2", "Wound depth", 0.2, "cm"),             # depth
    ("89260-4", "Wound area", 9.92, "cm2"),            # area
]
for loinc_code, display, value, unit in w6_measurements_current:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "category": [{"coding": [{"system": "http://terminology.hl7.org/CodeSystem/observation-category", "code": "exam"}]}],
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
        "focus": [{"reference": f"Condition/{W6_ID}"}],
        "effectiveDateTime": "2025-09-15",
        "valueQuantity": {"value": value, "unit": unit, "system": "http://unitsofmeasure.org", "code": unit},
    })

# Wound bed composition for #6: 90% granulation, 10% slough
for loinc_code, display, value in [
    ("72371-8", "Wound bed granulation", 90),
    ("72370-0", "Wound bed slough", 10),
    ("72369-2", "Wound bed eschar", 0),
    ("72372-6", "Wound bed epithelial", 0),
]:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
        "focus": [{"reference": f"Condition/{W6_ID}"}],
        "effectiveDateTime": "2025-09-15",
        "valueQuantity": {"value": value, "unit": "%", "system": "http://unitsofmeasure.org", "code": "%"},
    })

# ── 9. Wound #6 Previous Measurements (9/1/2025) ──────────────────────────
print("Creating Wound #6 Measurements (9/1)...")
for loinc_code, display, value, unit in [
    ("39126-8", "Body height --length", 3.2, "cm"),
    ("39125-0", "Body height --width", 3.2, "cm"),
    ("44964-2", "Wound depth", 0.2, "cm"),
    ("89260-4", "Wound area", 10.24, "cm2"),
]:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "category": [{"coding": [{"system": "http://terminology.hl7.org/CodeSystem/observation-category", "code": "exam"}]}],
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{PREV_ENC_ID}"},
        "focus": [{"reference": f"Condition/{W6_ID}"}],
        "effectiveDateTime": "2025-09-01",
        "valueQuantity": {"value": value, "unit": unit, "system": "http://unitsofmeasure.org", "code": unit},
    })

# ── 10. Wound #7 Measurements (9/15/2025) ─────────────────────────────────
print("Creating Wound #7 Measurements (9/15)...")
for loinc_code, display, value, unit in [
    ("39126-8", "Body height --length", 6.4, "cm"),
    ("39125-0", "Body height --width", 3.7, "cm"),
    ("44964-2", "Wound depth", 0.2, "cm"),
    ("89260-4", "Wound area", 23.68, "cm2"),
]:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "category": [{"coding": [{"system": "http://terminology.hl7.org/CodeSystem/observation-category", "code": "exam"}]}],
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
        "focus": [{"reference": f"Condition/{W7_ID}"}],
        "effectiveDateTime": "2025-09-15",
        "valueQuantity": {"value": value, "unit": unit, "system": "http://unitsofmeasure.org", "code": unit},
    })

# Wound bed composition for #7: 100% granulation
for loinc_code, display, value in [
    ("72371-8", "Wound bed granulation", 100),
    ("72370-0", "Wound bed slough", 0),
    ("72369-2", "Wound bed eschar", 0),
    ("72372-6", "Wound bed epithelial", 0),
]:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
        "focus": [{"reference": f"Condition/{W7_ID}"}],
        "effectiveDateTime": "2025-09-15",
        "valueQuantity": {"value": value, "unit": "%", "system": "http://unitsofmeasure.org", "code": "%"},
    })

# ── 11. Wound #7 Previous Measurements (9/1/2025) ─────────────────────────
print("Creating Wound #7 Measurements (9/1)...")
for loinc_code, display, value, unit in [
    ("39126-8", "Body height --length", 6.6, "cm"),
    ("39125-0", "Body height --width", 3.8, "cm"),
    ("44964-2", "Wound depth", 0.2, "cm"),
    ("89260-4", "Wound area", 25.08, "cm2"),
]:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "category": [{"coding": [{"system": "http://terminology.hl7.org/CodeSystem/observation-category", "code": "exam"}]}],
        "code": {"coding": [{"system": LOINC, "code": loinc_code, "display": display}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{PREV_ENC_ID}"},
        "focus": [{"reference": f"Condition/{W7_ID}"}],
        "effectiveDateTime": "2025-09-01",
        "valueQuantity": {"value": value, "unit": unit, "system": "http://unitsofmeasure.org", "code": unit},
    })

# ── 12. Pain Observations ─────────────────────────────────────────────────
print("Creating Pain Observations...")
for wound_ref, wound_label in [(W6_ID, "Wound #6"), (W7_ID, "Wound #7")]:
    fhir_post(token, {
        "resourceType": "Observation",
        "status": "final",
        "code": {"coding": [{"system": LOINC, "code": "72514-3", "display": "Pain severity - 0-10 verbal numeric rating"}]},
        "subject": {"reference": f"Patient/{PID}"},
        "encounter": {"reference": f"Encounter/{ENC_ID}"},
        "focus": [{"reference": f"Condition/{wound_ref}"}],
        "effectiveDateTime": "2025-09-15",
        "valueQuantity": {"value": 3, "unit": "{score}", "system": "http://unitsofmeasure.org", "code": "{score}"},
        "note": [{"text": f"{wound_label}: Pain level 3/10"}],
    })

# ── 13. Exudate Observations ──────────────────────────────────────────────
print("Creating Exudate Observations...")
# Wound #6: Large sero-sanguineous
fhir_post(token, {
    "resourceType": "Observation",
    "status": "final",
    "code": {"coding": [{"system": LOINC, "code": "39116-9", "display": "Wound drainage amount"}]},
    "subject": {"reference": f"Patient/{PID}"},
    "encounter": {"reference": f"Encounter/{ENC_ID}"},
    "focus": [{"reference": f"Condition/{W6_ID}"}],
    "effectiveDateTime": "2025-09-15",
    "valueCodeableConcept": {"coding": [{"system": SNOMED, "code": "255509001", "display": "Large"}], "text": "Large amount of sero-sanguineous drainage, no odor"},
})
# Wound #7: Heavy sero-sanguineous
fhir_post(token, {
    "resourceType": "Observation",
    "status": "final",
    "code": {"coding": [{"system": LOINC, "code": "39116-9", "display": "Wound drainage amount"}]},
    "subject": {"reference": f"Patient/{PID}"},
    "encounter": {"reference": f"Encounter/{ENC_ID}"},
    "focus": [{"reference": f"Condition/{W7_ID}"}],
    "effectiveDateTime": "2025-09-15",
    "valueCodeableConcept": {"coding": [{"system": SNOMED, "code": "255508009", "display": "Heavy"}], "text": "Heavy amount of sero-sanguineous drainage, no odor"},
})

# ── 14. CarePlan (Treatment Orders) ───────────────────────────────────────
print("Creating CarePlan...")
fhir_post(token, {
    "resourceType": "CarePlan",
    "status": "active",
    "intent": "plan",
    "title": "Wound Care Treatment Plan - Huff, Lina",
    "subject": {"reference": f"Patient/{PID}"},
    "encounter": {"reference": f"Encounter/{ENC_ID}"},
    "author": {"reference": f"Practitioner/{PRACT_ID}"},
    "created": "2025-09-15",
    "addresses": [
        {"reference": f"Condition/{W6_ID}"},
        {"reference": f"Condition/{W7_ID}"},
    ],
    "activity": [
        {
            "detail": {
                "kind": "ServiceRequest",
                "code": {"text": "Wound #6 Left Heel - Wound cleansing and dressing"},
                "status": "scheduled",
                "description": "Cleanse wound with Normal Saline, pat dry. Place honey fiber in wound bed, "
                    "then place a collagen sheet on top of honey fiber, next place Ca++ Alginate over "
                    "the honey fiber, next cover with bordered foam. Daily and prn.",
            }
        },
        {
            "detail": {
                "kind": "ServiceRequest",
                "code": {"text": "Wound #7 Sacral - Wound cleansing and dressing"},
                "status": "scheduled",
                "description": "Cleanse wound with Normal Saline, pat dry. Place honey fiber on open areas, "
                    "then apply viscopaste to periwound area and cover with bordered foam daily and prn.",
            }
        },
        {
            "detail": {
                "kind": "ServiceRequest",
                "code": {"text": "Pain management"},
                "status": "scheduled",
                "description": "Assess patient for pain prior to wound assessment, procedure, or dressing change. "
                    "If indicated, administer prescribed pain medication 30 to 60 minutes before the procedure.",
            }
        },
        {
            "detail": {
                "kind": "ServiceRequest",
                "code": {"text": "Nutrition"},
                "status": "scheduled",
                "description": "Maximize nutrition for wound healing per dietician's recommendations.",
            }
        },
        {
            "detail": {
                "kind": "ServiceRequest",
                "code": {"text": "Offloading"},
                "status": "scheduled",
                "description": "Implement appropriate offloading interventions. Continue to encourage compliance "
                    "and assistance with offloading and turning/repositioning.",
            }
        },
        {
            "detail": {
                "kind": "ServiceRequest",
                "code": {"text": "Incontinence/Moisture Management"},
                "status": "scheduled",
                "description": "Barrier cream/ointment 3x per day and after incontinent episodes. "
                    "Maintain prompt cleansing and moisture management. Use breathable alternatives to briefs.",
            }
        },
    ],
    "note": [{"text": "Plan of care discussed with facility nursing staff and patient. "
        "Education provided to patient and family/caregiver. Understanding of education verbalized."}],
})

# ── 15. Procedure: Debridement of Wound #6 ────────────────────────────────
print("Creating Procedure (Debridement)...")
fhir_post(token, {
    "resourceType": "Procedure",
    "status": "completed",
    "category": {
        "coding": [{"system": SNOMED, "code": "399867007", "display": "Debridement of wound"}]
    },
    "code": {
        "coding": [{"system": SNOMED, "code": "441509004", "display": "Surgical wound debridement"}],
        "text": "Skin/subcutaneous tissue level excisional/surgical debridement, total area 9.92 sq cm",
    },
    "subject": {"reference": f"Patient/{PID}"},
    "encounter": {"reference": f"Encounter/{ENC_ID}"},
    "performedDateTime": "2025-09-15",
    "performer": [{"actor": {"reference": f"Practitioner/{PRACT_ID}"}}],
    "bodySite": [{
        "coding": [{"system": SNOMED, "code": "76853006", "display": "Heel"}],
        "text": "Left Heel",
    }],
    "note": [{
        "text": "Wound #6 (Diabetic Ulcer) left heel. Adipose, dermis, epidermis and subcutaneous were removed "
            "along with devitalized tissue: biofilm, exudate and slough. Instrument: curette. "
            "Pain control: Benzocaine Spray. Time out conducted. Minimal bleeding controlled with pressure. "
            "Tolerated well, pain 0 during / 1 after. "
            "Post-debridement: 3.1cm x 3.2cm x 0.3cm depth; area 9.92 sq cm, volume 2.976 cc."
    }],
    "usedCode": [{"coding": [{"system": SNOMED, "code": "309405001", "display": "Curette"}]}],
})

# ── 16. SOAP Note as DocumentReference ─────────────────────────────────────
print("Creating SOAP Note (DocumentReference)...")

soap_text = """SOAP Note — Huff, Lina — 09/15/2025
Encounter with Rodriguez, Marco NP (NPI: 1861191926)
Facility: Northside Health and Rehab

SUBJECTIVE:
Information obtained from the chart. Patient being evaluated for subsequent wound assessment.
Allergies: Calcium Channel Blockers.
Duration: Date of initial visit: 02/22/2025.
74-year-old patient with significant PMH of acute osteomyelitis, DM2, cellulitis, pressure ulcer,
lymphedema, MRSA infection, HTN, morbid obesity. Presents for evaluation and management of wounds.
Significant contributors: diabetic and vascular complicating factors, generalized muscle weakness,
impaired mobility, inevitable effects of aging. Education provided regarding pressure relief,
general offloading, and frequent repositioning.

9/15/2025 Follow up evaluation. DFU to L heel with decreased surface area. Sacral wound decreased
in surface area. Excisional debridement performed on L heel. Denies pain or discomfort at rest.
Patient education about wound care management and comorbidities given. Patient on low air mattress,
heel offloading boots, wheelchair cushion in place. Dietitian consult, house supplementation.
POC discussed with patient and WCN. Continued monitoring and proper wound care recommended.
Follow up on next provider visit.

Labs obtained on 7/1/2025: HgbA1c 6.4, albumin 2.2 (L). CBC: WBC 10.9 (H), RBC 2.81 (L),
hemoglobin 8.4 (L), hematocrit 25.6 (L). Renal US 6/19/2025: mild bilateral hydronephrosis.
Labs 8/6/2025: (L) RBC 3.53, (L) HBT 11.0.

OBJECTIVE:
Vitals: Ht 65 in (165.1 cm), Wt 205.6 lbs (93.45 kg), BMI 34.2, Temp 98°F (36.67°C),
Pulse 64 bpm, RR 19, BP 114/68 mmHg.

Wound #6 Left Heel — Wagner Grade 3 Diabetic Ulcer — Status: Not Healed
Current measurements: 3.1cm L x 3.2cm W x 0.2cm D, area 9.92 sq cm, volume 1.984 cc.
Previous (9/1/2025): 3.2cm L x 3.2cm W x 0.2cm D, area 10.24 sq cm, volume 2.048 cc.
Hypergranulation noted. No tunneling, sinus tract, or undermining.
Large sero-sanguineous drainage, no odor. Pain 3/10. Wound margin well defined.
Wound bed: 90% granulation, 10% slough; no eschar, no epithelialization.
Wound is improving.
Periwound: texture normal, moisture normal, color normal, temperature WNL. No infection signs.

Wound #7 Sacral — Stage 3 Pressure Injury — Status: Not Healed
Current measurements: 6.4cm L x 3.7cm W x 0.2cm D, area 23.68 sq cm, volume 4.736 cc.
Previous (9/1/2025): 6.6cm L x 3.8cm W x 0.2cm D, area 25.08 sq cm, volume 5.016 cc.
No tunneling, sinus tract, or undermining.
Heavy sero-sanguineous drainage, no odor. Pain 3/10. Wound margin well defined.
Wound bed: 100% granulation; no slough, eschar, epithelialization.
Wound is improving.
Periwound: texture normal, moisture normal, color normal, temperature WNL. No infection signs.

Procedure — Wound #6 Debridement:
Skin/subcutaneous tissue level excisional/surgical debridement, total area 9.92 sq cm.
Tissue removed: adipose, dermis, epidermis, subcutaneous, devitalized (biofilm, exudate, slough).
Instrument: curette. Pain control: Benzocaine Spray. Minimal bleeding, pressure hemostasis.
Tolerated well (pain 0 during / 1 after).
Post-debridement: 3.1cm x 3.2cm x 0.3cm; area 9.92 sq cm, volume 2.976 cc.

ASSESSMENT:
Active Problems:
E11.621 - Type 2 diabetes mellitus with foot ulcer
L97.429 - Non-pressure chronic ulcer of left heel and midfoot
M86.171 - Other acute osteomyelitis, right ankle and foot
Z16.12 - Extended spectrum beta lactamase (ESBL) resistance
E11.40 - Type 2 DM with diabetic neuropathy
E11.69 - Type 2 DM with other specified complication
E66.01 - Morbid obesity due to excess calories
I73.9 - Peripheral vascular disease
I89.0 - Lymphedema
F33.9 - Major depressive disorder, recurrent
M62.81 - Muscle weakness (generalized)
A49.02 - MRSA infection
Z89.422 - Acquired absence of other left toe(s)
L89.153 - Pressure ulcer of sacral region, stage 3

Healing expected to be delayed due to identified barriers.
Barriers: Diabetes, impaired mobility, incontinence, infection, aging, malnutrition,
non-adherence/lifestyle choices, psychosocial factors, vascular issues.
Due to medical complexity, skin breakdown is a clinically expected outcome.

PLAN:
Wound #6 Left Heel: Cleanse with NS, pat dry. Place honey fiber in wound bed, collagen sheet,
Ca++ Alginate, cover with bordered foam. Daily and prn.
Wound #7 Sacral: Cleanse with NS, pat dry. Place honey fiber on open areas, apply viscopaste
to periwound, cover with bordered foam. Daily and prn.

Additional Orders:
- Fall Risk Assessment follow-up
- Pain assessment prior to wound care
- Nutrition: maximize per dietitian recommendations
- Offloading: appropriate interventions, encourage compliance
- Incontinence: barrier cream 3x/day + after episodes, breathable alternatives
- POC discussed with nursing staff, patient, family/caregiver
- Education provided; understanding verbalized

Short Term Goals: Understanding of treatment plan; skills to maintain POC; identify/report infection.
Long Term Goals: Knowledge of risk factors/prevention; improved QOL/function; maintain wound status.
Clinical Goals: Remove nonviable tissue; prevent/treat infection; restore moisture balance;
promote epithelial advancement; reduce modifiable risk factors; improve vascular status.

Signed: Rodriguez, Marco NP (NPI 1861191926) — 09/15/2025 12:35:23 AM (ET)
"""

import base64 as b64
soap_b64 = b64.b64encode(soap_text.encode()).decode()
fhir_post(token, {
    "resourceType": "DocumentReference",
    "status": "current",
    "type": {
        "coding": [{"system": LOINC, "code": "11506-3", "display": "Progress note"}]
    },
    "category": [
        {"coding": [{"system": LOINC, "code": "11536-0", "display": "Notes"}]}
    ],
    "subject": {"reference": f"Patient/{PID}"},
    "author": [{"reference": f"Practitioner/{PRACT_ID}"}],
    "date": "2025-09-15T00:35:23-05:00",
    "description": "SOAP Note - Wound Care Follow-up 09/15/2025",
    "content": [{
        "attachment": {
            "contentType": "text/plain",
            "data": soap_b64,
            "title": "SOAP Note - Huff, Lina - 09/15/2025",
        }
    }],
    "context": {
        "encounter": [{"reference": f"Encounter/{ENC_ID}"}],
        "period": {"start": "2025-09-15", "end": "2025-09-15"},
    },
})

# ── 17. Progress Note (9/1/2025) as separate DocumentReference ────────────
print("Creating Progress Note (9/1/2025)...")

progress_note_sep1 = """Progress Note — Huff, Lina — 09/01/2025
Encounter with Rodriguez, Marco NP (NPI: 1861191926)
Facility: Northside Health and Rehab

SUBJECTIVE:
Information obtained from chart. Patient evaluated for subsequent wound assessment.
Allergies: Calcium Channel Blockers.
Initial visit: 02/22/2025.
74-year-old with PMH: acute osteomyelitis, DM2, cellulitis, pressure ulcer, lymphedema,
MRSA infection, HTN, morbid obesity.

9/01/2025 Follow up evaluation. DFU to L heel with stable surface area. Sacral wound
decreased in surface area. Silver nitrate applied to left heel. Denies pain or discomfort.
Nurse to check S/S of infection, increased pain, change in color/temperature/exudate.
OT/PT interventions, devices. Continue medications by medical team directive.
Patient on low air mattress, heel offloading boots, wheelchair cushion. Dietitian consult.
POC discussed with patient and WCN. Follow up on next provider visit.

OBJECTIVE:
Vitals: Ht 65 in (165.1 cm), Wt 205.6 lbs (93.45 kg), BMI 34.2, Temp 98°F,
Pulse 64 bpm, RR 19, BP 114/68 mmHg.

Wound #6 Left Heel — Wagner Grade 3 Diabetic Ulcer — Status: Not Healed
Current: 3.2cm L x 3.2cm W x 0.2cm D, area 10.24 sq cm, volume 2.048 cc.
Previous (8/25/2025): 3.2cm x 3.2cm x 0.2cm, area 10.24 sq cm, volume 2.048 cc.
Hypergranulation noted. No tunneling/sinus tract/undermining.
Large sero-sanguineous drainage, no odor. Pain 3/10. Margin well defined.
Wound bed: 100% granulation. No change in wound progression.
Periwound: normal.

Wound #7 Sacral — Stage 3 Pressure Injury — Status: Not Healed
Current: 6.6cm L x 3.8cm W x 0.2cm D, area 25.08 sq cm, volume 5.016 cc.
Previous (8/25/2025): 6.8cm x 3.9cm x 0.2cm, area 26.52 sq cm, volume 5.304 cc.
No tunneling/sinus tract/undermining.
Heavy sero-sanguineous drainage, no odor. Pain 3/10. Margin well defined.
Wound bed: 100% granulation. Wound is improving.
Periwound: normal.

Procedure — Wound #6: Chemical cautery, lower left extremity. Pain control: Benzocaine Spray.
Bordered foam dressing applied. Moderate bleeding, hemostasis by silver nitrate.
Tolerated well (pain 0 during / 1 after).

ASSESSMENT:
Same active ICD-10 diagnoses. Healing delayed due to barriers (diabetes, mobility,
incontinence, infection, aging, malnutrition, vascular).

PLAN:
Same wound orders as ongoing plan. Follow-up routine.

Signed: Rodriguez, Marco NP (NPI 1861191926) — 09/06/2025 04:08:41 PM (ET)
"""

progress_b64 = b64.b64encode(progress_note_sep1.encode()).decode()
fhir_post(token, {
    "resourceType": "DocumentReference",
    "status": "current",
    "type": {
        "coding": [{"system": LOINC, "code": "11506-3", "display": "Progress note"}]
    },
    "category": [
        {"coding": [{"system": LOINC, "code": "11536-0", "display": "Notes"}]}
    ],
    "subject": {"reference": f"Patient/{PID}"},
    "author": [{"reference": f"Practitioner/{PRACT_ID}"}],
    "date": "2025-09-06T16:08:41-05:00",
    "description": "Progress Note - Wound Care Follow-up 09/01/2025",
    "content": [{
        "attachment": {
            "contentType": "text/plain",
            "data": progress_b64,
            "title": "Progress Note - Huff, Lina - 09/01/2025",
        }
    }],
    "context": {
        "encounter": [{"reference": f"Encounter/{PREV_ENC_ID}"}],
        "period": {"start": "2025-09-01", "end": "2025-09-01"},
    },
})

# ── Summary ────────────────────────────────────────────────────────────────
print(f"""
{'='*70}
DONE! All FHIR resources created successfully.
{'='*70}

Patient:      {PID}  (Huff, Lina)
Practitioner: {PRACT_ID}  (Rodriguez, Marco NP)
Encounter:    {ENC_ID}  (9/15/2025 follow-up)
Prev Enc:     {PREV_ENC_ID}  (9/1/2025 follow-up)
Wound #6:     {W6_ID}  (Left Heel, Diabetic Ulcer, Wagner Grade 3)
Wound #7:     {W7_ID}  (Sacral, Pressure Injury, Stage 3)

Wound Care Dashboard URL:
  http://localhost:3000/wound-care/{PID}
""")
