#!/usr/bin/env python3
"""
Create patient portal user for the Vivos demo.
Sets up access policy and invites Robert Martinez as a patient user.
"""
import requests
import hashlib
import base64
import os
import json

BASE_URL = "http://localhost:8103"
EMAIL = "admin@example.com"
PASSWORD = "medplum_admin"
PATIENT_EMAIL = "robert.martinez@example.com"
PATIENT_PASSWORD = "Patient123!"

def pkce_auth():
    """Authenticate via PKCE flow."""
    verifier = base64.urlsafe_b64encode(os.urandom(32)).rstrip(b'=').decode()
    challenge = base64.urlsafe_b64encode(
        hashlib.sha256(verifier.encode()).digest()
    ).rstrip(b'=').decode()

    # Get auth code
    r = requests.post(f"{BASE_URL}/auth/login", json={
        "email": EMAIL,
        "password": PASSWORD,
        "codeChallengeMethod": "S256",
        "codeChallenge": challenge,
    })
    r.raise_for_status()
    code = r.json().get("code")
    if not code:
        # Might need to pick a project
        login_id = r.json().get("login")
        memberships = r.json().get("memberships", [])
        if memberships:
            r2 = requests.post(f"{BASE_URL}/auth/profile", json={
                "login": login_id,
                "profile": memberships[0]["profile"]["reference"]
            })
            r2.raise_for_status()
            code = r2.json().get("code")

    # Exchange code for token
    r3 = requests.post(f"{BASE_URL}/oauth2/token", data={
        "grant_type": "authorization_code",
        "code": code,
        "code_verifier": verifier,
    }, headers={"Content-Type": "application/x-www-form-urlencoded"})
    r3.raise_for_status()
    return r3.json()["access_token"]


def main():
    print("Authenticating as admin...")
    token = pkce_auth()
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    print("Authenticated!")

    # Get project ID
    print("\nGetting project info...")
    r = requests.get(f"{BASE_URL}/fhir/R4/Project?_count=1", headers=headers)
    r.raise_for_status()
    projects = r.json().get("entry", [])
    if not projects:
        # Try the userinfo endpoint
        r = requests.get(f"{BASE_URL}/oauth2/userinfo", headers=headers)
        r.raise_for_status()
        project_id = r.json().get("project", {}).get("reference", "").replace("Project/", "")
    else:
        project_id = projects[0]["resource"]["id"]
    print(f"Project ID: {project_id}")

    # Step 1: Create an AccessPolicy for patients
    print("\nCreating patient access policy...")
    access_policy = {
        "resourceType": "AccessPolicy",
        "name": "Patient Portal Access",
        "resource": [
            {
                "resourceType": "Patient",
                "criteria": "Patient?_id=%patient.id"
            },
            {
                "resourceType": "Observation",
                "criteria": "Observation?patient=%patient"
            },
            {
                "resourceType": "Condition",
                "criteria": "Condition?patient=%patient"
            },
            {
                "resourceType": "CarePlan",
                "criteria": "CarePlan?patient=%patient"
            },
            {
                "resourceType": "Coverage",
                "criteria": "Coverage?beneficiary=%patient"
            },
            {
                "resourceType": "Appointment",
                "criteria": "Appointment?patient=%patient"
            },
            {
                "resourceType": "QuestionnaireResponse",
                "criteria": "QuestionnaireResponse?subject=%patient"
            },
            {
                "resourceType": "Communication",
                "criteria": "Communication?subject=%patient"
            },
            {
                "resourceType": "Practitioner"
            },
            {
                "resourceType": "Schedule"
            }
        ]
    }

    r = requests.post(f"{BASE_URL}/fhir/R4/AccessPolicy", headers=headers, json=access_policy)
    r.raise_for_status()
    policy = r.json()
    policy_id = policy["id"]
    print(f"Created AccessPolicy: {policy_id}")

    # Step 2: Set as project's defaultPatientAccessPolicy
    print("\nSetting default patient access policy on project...")
    # Get the current project
    r = requests.get(f"{BASE_URL}/fhir/R4/Project/{project_id}", headers=headers)
    r.raise_for_status()
    project = r.json()

    # Update project with defaultPatientAccessPolicy
    project["defaultPatientAccessPolicy"] = {
        "reference": f"AccessPolicy/{policy_id}"
    }
    r = requests.put(f"{BASE_URL}/fhir/R4/Project/{project_id}", headers=headers, json=project)
    r.raise_for_status()
    print("Updated project with defaultPatientAccessPolicy")

    # Step 3: Find Robert Martinez
    print("\nFinding Robert Martinez...")
    r = requests.get(f"{BASE_URL}/fhir/R4/Patient?name=Martinez", headers=headers)
    r.raise_for_status()
    patients = r.json().get("entry", [])
    if not patients:
        print("ERROR: Robert Martinez not found!")
        return
    martinez = patients[0]["resource"]
    martinez_id = martinez["id"]
    print(f"Found Robert Martinez: Patient/{martinez_id}")

    # Step 4: Invite Robert Martinez as a patient user
    print(f"\nInviting Robert Martinez as patient user ({PATIENT_EMAIL})...")
    invite_body = {
        "resourceType": "Patient",
        "firstName": "Robert",
        "lastName": "Martinez",
        "email": PATIENT_EMAIL,
        "password": PATIENT_PASSWORD,
        "sendEmail": False
    }

    r = requests.post(
        f"{BASE_URL}/admin/projects/{project_id}/invite",
        headers=headers,
        json=invite_body
    )
    r.raise_for_status()
    result = r.json()
    print(f"Invited! Membership: {result.get('membership', {}).get('id', 'unknown')}")

    # Step 5: Link the membership to the existing Patient resource
    # The invite creates a new Patient - we need to update the membership to point to the existing one
    membership_id = result.get("membership", {}).get("id")
    new_patient_id = result.get("profile", {}).get("id")

    if membership_id and new_patient_id != martinez_id:
        print(f"\nLinking membership to existing Patient/{martinez_id}...")
        # Get the membership
        r = requests.get(f"{BASE_URL}/fhir/R4/ProjectMembership/{membership_id}", headers=headers)
        r.raise_for_status()
        membership = r.json()

        # Update to point to existing patient
        membership["profile"] = {"reference": f"Patient/{martinez_id}", "display": "Robert Martinez"}
        r = requests.put(f"{BASE_URL}/fhir/R4/ProjectMembership/{membership_id}", headers=headers, json=membership)
        r.raise_for_status()
        print("Membership linked to existing Patient!")

        # Delete the duplicate patient created by invite
        print(f"Cleaning up duplicate Patient/{new_patient_id}...")
        r = requests.delete(f"{BASE_URL}/fhir/R4/Patient/{new_patient_id}", headers=headers)
        if r.status_code < 300:
            print("Duplicate patient deleted")
        else:
            print(f"Note: Could not delete duplicate (status {r.status_code}), not critical")

    print("\n" + "="*60)
    print("PATIENT PORTAL LOGIN CREDENTIALS")
    print("="*60)
    print(f"Email:    {PATIENT_EMAIL}")
    print(f"Password: {PATIENT_PASSWORD}")
    print("="*60)
    print("\nTo demo: Sign out of the provider app, then sign in with")
    print("the patient credentials above. You'll see the patient portal.")


if __name__ == "__main__":
    main()
