// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Title } from '@mantine/core';
import type { Schedule } from '@medplum/fhirtypes';
import { Document, Scheduler, useMedplum } from '@medplum/react';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import { Loading } from '../components/Loading';

export function SchedulePage(): JSX.Element {
  const medplum = useMedplum();
  const [schedule, setSchedule] = useState<Schedule | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    medplum
      .searchOne('Schedule', {})
      .then((s: Schedule | undefined) => {
        setSchedule(s);
        setLoading(false);
      })
      .catch((err: unknown) => {
        console.error(err);
        setLoading(false);
      });
  }, [medplum]);

  if (loading) {
    return <Loading />;
  }

  if (!schedule) {
    return (
      <Document width={600}>
        <Title order={2} mb="md">
          Scheduling
        </Title>
        <p>No schedule found. Upload sample data first (Setup → Upload Sample Patients).</p>
      </Document>
    );
  }

  return (
    <Document width={800}>
      <Title order={2} mb="md">
        Book Appointment
      </Title>
      <Scheduler
        schedule={schedule}
        questionnaire={{
          resourceType: 'Questionnaire',
          status: 'active',
          name: 'appointment-booking',
          item: [
            {
              id: 'reason',
              linkId: 'visit-reason',
              type: 'choice',
              text: 'Reason for Visit',
              answerOption: [
                {
                  valueCoding: {
                    system: 'http://snomed.info/sct',
                    code: '73430006',
                    display: 'Sleep apnea evaluation',
                  },
                },
                {
                  valueCoding: {
                    system: 'http://snomed.info/sct',
                    code: '185349003',
                    display: 'Follow-up consultation',
                  },
                },
                {
                  valueCoding: {
                    system: 'http://snomed.info/sct',
                    code: '386053000',
                    display: 'Oral appliance fitting',
                  },
                },
                {
                  valueCoding: {
                    system: 'http://snomed.info/sct',
                    code: '410620009',
                    display: 'Treatment progress review',
                  },
                },
              ],
            },
            {
              id: 'notes',
              linkId: 'visit-notes',
              type: 'string',
              text: 'Additional Notes',
            },
          ],
        }}
      />
    </Document>
  );
}
