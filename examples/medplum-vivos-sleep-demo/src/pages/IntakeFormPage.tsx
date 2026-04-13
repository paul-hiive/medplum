// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { showNotification } from '@mantine/notifications';
import { createReference, normalizeErrorString } from '@medplum/core';
import type { Patient, QuestionnaireResponse, QuestionnaireResponseItem, Reference, Observation, Condition } from '@medplum/fhirtypes';
import { Document, QuestionnaireForm, useMedplum, useMedplumProfile } from '@medplum/react';
import { IconCircleCheck, IconCircleOff } from '@tabler/icons-react';
import { useCallback, useContext, useEffect, useState } from 'react';
import type { JSX } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Loading } from '../components/Loading';
import { IntakeQuestionnaireContext } from '../Questionnaire.context';
import type { Questionnaire } from '@medplum/fhirtypes';

function getAnswer(items: QuestionnaireResponseItem[] | undefined, linkId: string): string | undefined {
  if (!items) return undefined;
  for (const item of items) {
    if (item.linkId === linkId) {
      const a = item.answer?.[0];
      return a?.valueString ?? a?.valueDate ?? a?.valueCoding?.display ?? a?.valueCoding?.code ?? a?.valueDecimal?.toString() ?? a?.valueInteger?.toString();
    }
    const nested = getAnswer(item.item, linkId);
    if (nested) return nested;
  }
  return undefined;
}

function isYes(items: QuestionnaireResponseItem[] | undefined, linkId: string): boolean {
  const val = getAnswer(items, linkId);
  return val === 'Yes' || val === 'Y' || val === 'true';
}

function getEpworthScore(items: QuestionnaireResponseItem[] | undefined): number {
  const epworthIds = [
    'sitting-reading', 'watching-tv', 'sitting-inactive-public', 'passenger-car',
    'lying-down-afternoon', 'sitting-talking', 'sitting-quietly-after-lunch', 'in-car-stopped',
  ];
  let total = 0;
  for (const id of epworthIds) {
    const val = getAnswer(items, id);
    if (val) {
      const num = parseInt(val, 10);
      if (!isNaN(num)) total += num;
    }
  }
  return total;
}

interface IntakeFormPageProps {
  formName?: string;
}

export function IntakeFormPage({ formName }: IntakeFormPageProps): JSX.Element {
  const navigate = useNavigate();
  const medplum = useMedplum();
  const profile = useMedplumProfile();
  const { patientId } = useParams();
  const { questionnaire: intakeQuestionnaire } = useContext(IntakeQuestionnaireContext);

  const [questionnaire, setQuestionnaire] = useState<Questionnaire | undefined>(undefined);
  const [patient, setPatient] = useState<Patient | undefined>(undefined);

  useEffect(() => {
    if (patientId) {
      medplum.readResource('Patient', patientId).then(setPatient).catch(console.error);
    }
  }, [medplum, patientId]);

  useEffect(() => {
    if (formName) {
      medplum
        .searchOne('Questionnaire', { name: formName })
        .then(setQuestionnaire)
        .catch(console.error);
    } else {
      setQuestionnaire(intakeQuestionnaire);
    }
  }, [medplum, formName, intakeQuestionnaire]);

  const handleOnSubmit = useCallback(
    (response: QuestionnaireResponse) => {
      if (!questionnaire || !profile) {
        return;
      }

      const isIntakeForm = !formName;

      const submitForm = async (): Promise<void> => {
        // Save the QuestionnaireResponse, linking to patient if available
        await medplum.createResource<QuestionnaireResponse>({
          ...response,
          ...(patientId && { subject: { reference: `Patient/${patientId}` } }),
          author: createReference(profile),
        });

        // For sleep assessments, extract scores into Observation resources
        if (formName === 'vivos-sleep-assessment' && patientId) {
          const patientRef = `Patient/${patientId}`;
          const today = new Date().toISOString().split('T')[0];
          const items = response.item;

          // Calculate STOP-BANG score (count of "Yes" answers)
          const stopBangIds = ['snoring', 'tired', 'observed', 'pressure', 'bmi', 'age', 'neck', 'gender-male'];
          const stopBangScore = stopBangIds.filter((id) => isYes(items, id)).length;

          const stopBangObs: Observation = {
            resourceType: 'Observation',
            status: 'final',
            subject: { reference: patientRef },
            code: {
              coding: [{ system: 'http://snomed.info/sct', code: '442311008', display: 'STOP-BANG questionnaire score' }],
              text: 'STOP-BANG Screening Score',
            },
            valueQuantity: { value: stopBangScore, unit: 'score', system: 'http://unitsofmeasure.org', code: '{score}' },
            effectiveDateTime: today,
            interpretation: stopBangScore >= 5
              ? [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation', code: 'H', display: 'High' }] }]
              : stopBangScore >= 3
                ? [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation', code: 'H', display: 'High' }] }]
                : [],
            note: [{ text: stopBangScore >= 5 ? 'High risk for OSA (score ≥5).' : stopBangScore >= 3 ? 'Intermediate risk for OSA (score 3-4).' : 'Low risk for OSA (score 0-2).' }],
          };
          await medplum.createResource(stopBangObs);

          // Calculate Epworth Sleepiness Scale score
          const epworthScore = getEpworthScore(items);
          const epworthObs: Observation = {
            resourceType: 'Observation',
            status: 'final',
            subject: { reference: patientRef },
            code: {
              coding: [{ system: 'http://loinc.org', code: '55281-0', display: 'Epworth Sleepiness Scale' }],
              text: 'Epworth Sleepiness Scale Score',
            },
            valueQuantity: { value: epworthScore, unit: 'score', system: 'http://unitsofmeasure.org', code: '{score}' },
            effectiveDateTime: today,
            interpretation: epworthScore > 10
              ? [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation', code: 'H', display: 'High' }] }]
              : [],
            note: [{ text: epworthScore > 10 ? 'Score >10 indicates excessive daytime sleepiness.' : 'Normal range.' }],
          };
          await medplum.createResource(epworthObs);
        }

        // For intake forms, also create a Patient resource
        if (isIntakeForm) {
          const items = response.item;
          const firstName = getAnswer(items, 'first-name');
          const lastName = getAnswer(items, 'last-name');
          const dob = getAnswer(items, 'dob');
          const gender = getAnswer(items, 'gender');
          const phone = getAnswer(items, 'phone');
          const email = getAnswer(items, 'email');
          const street = getAnswer(items, 'street-address');
          const city = getAnswer(items, 'city');
          const state = getAnswer(items, 'state');
          const zip = getAnswer(items, 'zip');

          if (firstName && lastName) {
            const patient: Patient = {
              resourceType: 'Patient',
              name: [{ given: [firstName], family: lastName }],
              ...(dob && { birthDate: dob }),
              ...(gender && { gender: gender.toLowerCase() as Patient['gender'] }),
              telecom: [
                ...(phone ? [{ system: 'phone' as const, value: phone, use: 'mobile' as const }] : []),
                ...(email ? [{ system: 'email' as const, value: email }] : []),
              ],
              ...(street || city || state || zip
                ? {
                    address: [
                      {
                        ...(street && { line: [street] }),
                        ...(city && { city }),
                        ...(state && { state }),
                        ...(zip && { postalCode: zip }),
                        country: 'US',
                      },
                    ],
                  }
                : {}),
            };
            await medplum.createResource(patient);
          }
        }

        showNotification({
          icon: <IconCircleCheck />,
          title: 'Success',
          message: isIntakeForm ? 'Patient registered successfully' : 'Form submitted successfully',
        });
        navigate(patientId ? `/Patient/${patientId}` : '/Patient')?.catch(console.error);
        window.scrollTo(0, 0);
      };

      submitForm().catch((err) => {
        showNotification({
          color: 'red',
          icon: <IconCircleOff />,
          title: 'Error',
          message: normalizeErrorString(err),
        });
      });
    },
    [medplum, navigate, questionnaire, profile, formName, patientId]
  );

  if (!questionnaire) {
    return <Loading />;
  }

  if (patientId && !patient) {
    return <Loading />;
  }

  const patientName = patient
    ? `${patient.name?.[0]?.given?.join(' ') ?? ''} ${patient.name?.[0]?.family ?? ''}`.trim()
    : undefined;

  const subjectRef: Reference | undefined = patient
    ? { reference: `Patient/${patient.id}`, display: patientName }
    : undefined;

  const prefilledResponse: QuestionnaireResponse | undefined =
    patient && patientName
      ? {
          resourceType: 'QuestionnaireResponse',
          status: 'in-progress',
          item: [
            {
              linkId: 'patient-info',
              text: 'Patient Information',
              item: [
                {
                  linkId: 'assessment-patient-name',
                  text: 'Patient Name',
                  answer: [{ valueString: patientName }],
                },
                {
                  linkId: 'assessment-date',
                  text: 'Assessment Date',
                  answer: [{ valueDate: new Date().toISOString().split('T')[0] }],
                },
              ],
            },
          ],
        }
      : undefined;

  return (
    <Document width={800}>
      <QuestionnaireForm
        questionnaire={questionnaire}
        subject={subjectRef}
        questionnaireResponse={prefilledResponse}
        onSubmit={handleOnSubmit}
      />
    </Document>
  );
}
