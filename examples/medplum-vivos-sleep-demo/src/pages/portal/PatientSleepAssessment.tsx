// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { showNotification } from '@mantine/notifications';
import { createReference, normalizeErrorString } from '@medplum/core';
import type { Observation, Patient, Questionnaire, QuestionnaireResponse, QuestionnaireResponseItem } from '@medplum/fhirtypes';
import { Document, QuestionnaireForm, useMedplum, useMedplumProfile } from '@medplum/react';
import { IconCircleCheck, IconCircleOff } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { Loading } from '../../components/Loading';

function getAnswer(items: QuestionnaireResponseItem[] | undefined, linkId: string): string | undefined {
  if (!items) {
    return undefined;
  }
  for (const item of items) {
    if (item.linkId === linkId) {
      const a = item.answer?.[0];
      return (
        a?.valueString ??
        a?.valueDate ??
        a?.valueCoding?.display ??
        a?.valueCoding?.code ??
        a?.valueDecimal?.toString() ??
        a?.valueInteger?.toString()
      );
    }
    const nested = getAnswer(item.item, linkId);
    if (nested) {
      return nested;
    }
  }
  return undefined;
}

function isYes(items: QuestionnaireResponseItem[] | undefined, linkId: string): boolean {
  const val = getAnswer(items, linkId);
  return val === 'Yes' || val === 'Y' || val === 'true';
}

function getEpworthScore(items: QuestionnaireResponseItem[] | undefined): number {
  const epworthIds = [
    'sitting-reading',
    'watching-tv',
    'sitting-inactive-public',
    'passenger-car',
    'lying-down-afternoon',
    'sitting-talking',
    'sitting-quietly-after-lunch',
    'in-car-stopped',
  ];
  let total = 0;
  for (const id of epworthIds) {
    const val = getAnswer(items, id);
    if (val) {
      const num = parseInt(val, 10);
      if (!isNaN(num)) {
        total += num;
      }
    }
  }
  return total;
}

export function PatientSleepAssessment(): JSX.Element {
  const navigate = useNavigate();
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient;
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | undefined>(undefined);

  useEffect(() => {
    medplum
      .searchOne('Questionnaire', { name: 'vivos-sleep-assessment' })
      .then(setQuestionnaire)
      .catch(console.error);
  }, [medplum]);

  const prefilledResponse: QuestionnaireResponse | undefined =
    patient && questionnaire
      ? {
          resourceType: 'QuestionnaireResponse',
          questionnaire: `Questionnaire/${questionnaire.id}`,
          subject: createReference(patient),
          status: 'in-progress',
          item: [
            {
              linkId: 'patient-info',
              text: 'Patient Information',
              item: [
                {
                  linkId: 'assessment-patient-name',
                  text: 'Patient Name',
                  answer: [
                    {
                      valueString: `${patient.name?.[0]?.given?.[0] || ''} ${patient.name?.[0]?.family || ''}`.trim(),
                    },
                  ],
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

  const handleOnSubmit = useCallback(
    (response: QuestionnaireResponse) => {
      if (!questionnaire || !patient?.id) {
        return;
      }

      const submitForm = async (): Promise<void> => {
        const patientRef = `Patient/${patient.id}`;
        const today = new Date().toISOString().split('T')[0];

        await medplum.createResource<QuestionnaireResponse>({
          ...response,
          subject: { reference: patientRef },
          author: createReference(patient),
        });

        // Extract STOP-BANG score
        const items = response.item;
        const stopBangIds = ['snoring', 'tired', 'observed', 'pressure', 'bmi', 'age', 'neck', 'gender-male'];
        const stopBangScore = stopBangIds.filter((id) => isYes(items, id)).length;

        const stopBangObs: Observation = {
          resourceType: 'Observation',
          status: 'final',
          subject: { reference: patientRef },
          code: {
            coding: [
              { system: 'http://snomed.info/sct', code: '442311008', display: 'STOP-BANG questionnaire score' },
            ],
            text: 'STOP-BANG Screening Score',
          },
          valueQuantity: {
            value: stopBangScore,
            unit: 'score',
            system: 'http://unitsofmeasure.org',
            code: '{score}',
          },
          effectiveDateTime: today,
          interpretation:
            stopBangScore >= 3
              ? [
                  {
                    coding: [
                      {
                        system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation',
                        code: 'H',
                        display: 'High',
                      },
                    ],
                  },
                ]
              : [],
        };
        await medplum.createResource(stopBangObs);

        // Extract Epworth score
        const epworthScore = getEpworthScore(items);
        if (epworthScore > 0) {
          const epworthObs: Observation = {
            resourceType: 'Observation',
            status: 'final',
            subject: { reference: patientRef },
            code: {
              coding: [
                { system: 'http://snomed.info/sct', code: '716661000', display: 'Epworth Sleepiness Scale' },
              ],
              text: 'Epworth Sleepiness Scale Score',
            },
            valueQuantity: {
              value: epworthScore,
              unit: 'score',
              system: 'http://unitsofmeasure.org',
              code: '{score}',
            },
            effectiveDateTime: today,
            interpretation:
              epworthScore >= 11
                ? [
                    {
                      coding: [
                        {
                          system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation',
                          code: 'H',
                          display: 'High',
                        },
                      ],
                    },
                  ]
                : [],
          };
          await medplum.createResource(epworthObs);
        }

        showNotification({
          icon: <IconCircleCheck />,
          title: 'Success',
          message: 'Sleep assessment submitted successfully!',
        });
        navigate('/')?.catch(console.error);
      };

      submitForm().catch((err: unknown) => {
        showNotification({
          color: 'red',
          icon: <IconCircleOff />,
          title: 'Error',
          message: normalizeErrorString(err),
        });
      });
    },
    [medplum, questionnaire, patient, navigate]
  );

  if (!questionnaire) {
    return <Loading />;
  }

  return (
    <Document>
      <QuestionnaireForm
        questionnaire={questionnaire}
        onSubmit={handleOnSubmit}
        subject={patient ? createReference(patient) : undefined}
        questionnaireResponse={prefilledResponse}
      />
    </Document>
  );
}
