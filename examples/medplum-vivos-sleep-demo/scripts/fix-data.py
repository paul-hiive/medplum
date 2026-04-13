#!/usr/bin/env python3
import json, urllib.request, urllib.parse, hashlib, base64, secrets

BASE = "http://localhost:8103"

def post_form(path, data):
    req = urllib.request.Request(BASE + path, data=urllib.parse.urlencode(data).encode(), headers={"Content-Type": "application/x-www-form-urlencoded"}, method="POST")
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read())

def post_json(path, data, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(BASE + path, data=json.dumps(data).encode(), headers=headers, method="POST")
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read())

def get(path, token):
    req = urllib.request.Request(BASE + path, headers={"Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read())

def delete(path, token):
    req = urllib.request.Request(BASE + path, headers={"Authorization": f"Bearer {token}"}, method="DELETE")
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status
    except:
        pass

# Auth
cv = secrets.token_urlsafe(96)[:128]
cc = base64.urlsafe_b64encode(hashlib.sha256(cv.encode()).digest()).rstrip(b'=').decode()
login = post_json("/auth/login", {"email": "admin@example.com", "password": "medplum_admin", "scope": "openid", "codeChallengeMethod": "S256", "codeChallenge": cc})
token = post_form("/oauth2/token", {"grant_type": "authorization_code", "code": login["code"], "code_verifier": cv})["access_token"]
print("Authenticated.")

# Clean up broken resources with urn:uuid refs
print("\nCleaning up broken resources...")
for rt in ["Condition", "Observation", "Coverage", "CarePlan"]:
    results = get(f"/fhir/R4/{rt}?_count=100", token)
    for e in results.get("entry", []):
        r = e["resource"]
        ref_field = r.get("subject", r.get("beneficiary", {}))
        ref = ref_field.get("reference", "") if isinstance(ref_field, dict) else ""
        if "urn:uuid:" in ref:
            delete(f"/fhir/R4/{rt}/{r['id']}", token)
            print(f"  Deleted {rt}/{r['id']}")

# Resolve patient IDs
print("\nResolving patient IDs...")
pid = {}
for name in ["Martinez", "Johnson", "Thompson"]:
    result = get(f"/fhir/R4/Patient?family={name}", token)
    if result.get("entry"):
        pid[name.lower()] = result["entry"][0]["resource"]["id"]
result = get("/fhir/R4/Patient?family=Young&given=Emily", token)
if result.get("entry"):
    pid["young"] = result["entry"][0]["resource"]["id"]

pract = get("/fhir/R4/Practitioner?name=Chen", token)
pract_id = pract["entry"][0]["resource"]["id"]

for k, v in pid.items():
    print(f"  {k} -> {v}")
print(f"  dr chen -> {pract_id}")

m = f"Patient/{pid['martinez']}"
j = f"Patient/{pid['johnson']}"
t = f"Patient/{pid['thompson']}"
y = f"Patient/{pid['young']}"
dr = f"Practitioner/{pract_id}"

resources = [
    # MARTINEZ
    {"resourceType":"Condition","subject":{"reference":m},"clinicalStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-clinical","code":"active"}]},"verificationStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-ver-status","code":"confirmed"}]},"severity":{"coding":[{"system":"http://snomed.info/sct","code":"24484000","display":"Severe"}]},"code":{"coding":[{"system":"http://snomed.info/sct","code":"78275009","display":"Obstructive sleep apnea syndrome"}],"text":"Obstructive Sleep Apnea - Severe"},"onsetDateTime":"2023-08-15"},
    {"resourceType":"Condition","subject":{"reference":m},"clinicalStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-clinical","code":"active"}]},"verificationStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-ver-status","code":"confirmed"}]},"code":{"coding":[{"system":"http://snomed.info/sct","code":"38341003","display":"Hypertension"}],"text":"Essential Hypertension"}},
    {"resourceType":"Observation","status":"final","subject":{"reference":m},"code":{"coding":[{"system":"http://loinc.org","code":"69051-2","display":"Apnea hypopnea index"}],"text":"AHI Score"},"valueQuantity":{"value":38,"unit":"events/hour","system":"http://unitsofmeasure.org","code":"{events}/h"},"effectiveDateTime":"2023-08-15","interpretation":[{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation","code":"H","display":"High"}]}]},
    {"resourceType":"Observation","status":"final","subject":{"reference":m},"code":{"coding":[{"system":"http://loinc.org","code":"39156-5","display":"Body mass index"}],"text":"BMI"},"valueQuantity":{"value":31.2,"unit":"kg/m2","system":"http://unitsofmeasure.org","code":"kg/m2"},"effectiveDateTime":"2024-01-10"},
    {"resourceType":"Observation","status":"final","subject":{"reference":m},"code":{"coding":[{"system":"http://loinc.org","code":"55281-0","display":"Epworth Sleepiness Scale"}],"text":"Epworth Sleepiness Scale Score"},"valueQuantity":{"value":16,"unit":"score","system":"http://unitsofmeasure.org","code":"{score}"},"effectiveDateTime":"2024-01-10"},
    {"resourceType":"Observation","status":"final","subject":{"reference":m},"code":{"coding":[{"system":"http://snomed.info/sct","code":"442311008","display":"STOP-BANG questionnaire score"}],"text":"STOP-BANG Screening Score"},"valueQuantity":{"value":6,"unit":"score","system":"http://unitsofmeasure.org","code":"{score}"},"effectiveDateTime":"2024-01-10"},
    # JOHNSON
    {"resourceType":"Condition","subject":{"reference":j},"clinicalStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-clinical","code":"active"}]},"verificationStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-ver-status","code":"confirmed"}]},"severity":{"coding":[{"system":"http://snomed.info/sct","code":"6736007","display":"Moderate"}]},"code":{"coding":[{"system":"http://snomed.info/sct","code":"78275009","display":"Obstructive sleep apnea syndrome"}],"text":"Obstructive Sleep Apnea - Moderate"},"onsetDateTime":"2022-11-20"},
    {"resourceType":"Observation","status":"final","subject":{"reference":j},"code":{"coding":[{"system":"http://loinc.org","code":"69051-2","display":"Apnea hypopnea index"}],"text":"AHI Score"},"valueQuantity":{"value":22,"unit":"events/hour","system":"http://unitsofmeasure.org","code":"{events}/h"},"effectiveDateTime":"2022-11-20"},
    {"resourceType":"Observation","status":"final","subject":{"reference":j},"code":{"coding":[{"system":"http://loinc.org","code":"55281-0","display":"Epworth Sleepiness Scale"}],"text":"Epworth Sleepiness Scale Score"},"valueQuantity":{"value":14,"unit":"score","system":"http://unitsofmeasure.org","code":"{score}"},"effectiveDateTime":"2023-12-05"},
    # THOMPSON
    {"resourceType":"Condition","subject":{"reference":t},"clinicalStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-clinical","code":"active"}]},"verificationStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-ver-status","code":"confirmed"}]},"severity":{"coding":[{"system":"http://snomed.info/sct","code":"24484000","display":"Severe"}]},"code":{"coding":[{"system":"http://snomed.info/sct","code":"78275009","display":"Obstructive sleep apnea syndrome"}],"text":"Obstructive Sleep Apnea - Severe"},"onsetDateTime":"2023-03-10"},
    {"resourceType":"Observation","status":"final","subject":{"reference":t},"code":{"coding":[{"system":"http://loinc.org","code":"69051-2","display":"Apnea hypopnea index"}],"text":"AHI Score - Baseline"},"valueQuantity":{"value":45,"unit":"events/hour","system":"http://unitsofmeasure.org","code":"{events}/h"},"effectiveDateTime":"2023-03-10"},
    {"resourceType":"Observation","status":"final","subject":{"reference":t},"code":{"coding":[{"system":"http://loinc.org","code":"69051-2","display":"Apnea hypopnea index"}],"text":"AHI Score - 4 Month Follow-up"},"valueQuantity":{"value":18,"unit":"events/hour","system":"http://unitsofmeasure.org","code":"{events}/h"},"effectiveDateTime":"2024-07-15"},
    # YOUNG
    {"resourceType":"Condition","subject":{"reference":y},"clinicalStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-clinical","code":"active"}]},"verificationStatus":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/condition-ver-status","code":"confirmed"}]},"severity":{"coding":[{"system":"http://snomed.info/sct","code":"6736007","display":"Moderate"}]},"code":{"coding":[{"system":"http://snomed.info/sct","code":"78275009","display":"Obstructive sleep apnea syndrome"}],"text":"Obstructive Sleep Apnea - Moderate (Pediatric)"},"onsetDateTime":"2024-02-28"},
    # COVERAGES
    {"resourceType":"Coverage","status":"active","beneficiary":{"reference":m},"subscriber":{"reference":m},"relationship":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/subscriber-relationship","code":"self"}]},"payor":[{"display":"Blue Cross Blue Shield - PPO Gold"}],"class":[{"type":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/coverage-class","code":"plan"}]},"value":"PPO Gold","name":"BCBS PPO Gold Plan"}],"period":{"start":"2024-01-01","end":"2024-12-31"}},
    {"resourceType":"Coverage","status":"active","beneficiary":{"reference":j},"subscriber":{"reference":j},"relationship":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/subscriber-relationship","code":"self"}]},"payor":[{"display":"Aetna - HMO"}],"class":[{"type":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/coverage-class","code":"plan"}]},"value":"HMO Standard","name":"Aetna HMO Standard"}],"period":{"start":"2024-01-01","end":"2024-12-31"}},
    {"resourceType":"Coverage","status":"active","beneficiary":{"reference":t},"subscriber":{"reference":t},"relationship":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/subscriber-relationship","code":"self"}]},"payor":[{"display":"UnitedHealthcare - Choice Plus PPO"}],"class":[{"type":{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/coverage-class","code":"plan"}]},"value":"Choice Plus PPO","name":"UHC Choice Plus PPO"}],"period":{"start":"2024-01-01","end":"2024-12-31"}},
    # THOMPSON CAREPLAN
    {"resourceType":"CarePlan","status":"active","intent":"plan","subject":{"reference":t},"title":"Vivos DNA Appliance Treatment Plan","description":"12-month Vivos DNA oral appliance therapy for severe OSA","period":{"start":"2024-03-15","end":"2025-03-15"},"author":{"reference":dr,"display":"Dr. Sarah Chen"},"activity":[{"detail":{"status":"completed","description":"Initial impressions and DNA appliance fabrication"}},{"detail":{"status":"completed","description":"DNA appliance fitting and adjustment"}},{"detail":{"status":"completed","description":"1-month follow-up and appliance adjustment"}},{"detail":{"status":"in-progress","description":"4-month follow-up - sleep study and appliance check"}},{"detail":{"status":"scheduled","description":"8-month follow-up - progress assessment"}},{"detail":{"status":"scheduled","description":"12-month final evaluation and treatment completion"}}]},
]

print(f"\nCreating {len(resources)} resources...")
for r in resources:
    try:
        result = post_json(f"/fhir/R4/{r['resourceType']}", r, token)
        label = r.get("code", {}).get("text", r.get("title", r.get("resourceType")))
        print(f"  Created {result['resourceType']}/{result['id']}: {label}")
    except Exception as e:
        print(f"  ERROR {r['resourceType']}: {e}")

# Verify
print("\n=== VERIFICATION ===")
for name, ref in [("Martinez", m), ("Johnson", j), ("Thompson", t), ("Young", y)]:
    obs = get(f"/fhir/R4/Observation?patient={ref}", token)
    conds = get(f"/fhir/R4/Condition?patient={ref}", token)
    covs = get(f"/fhir/R4/Coverage?beneficiary={ref}", token)
    print(f"\n{name}: {len(obs.get('entry',[]))} obs, {len(conds.get('entry',[]))} conditions, {len(covs.get('entry',[]))} coverages")
    for oe in obs.get("entry", []):
        o = oe["resource"]
        print(f"  Obs: {o['code'].get('text','')} = {o.get('valueQuantity',{}).get('value','')}")
    for ce in conds.get("entry", []):
        c = ce["resource"]
        print(f"  Cond: {c['code']['coding'][0]['display']}")
