// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Badge, Card, Group, Stack, Text, Title } from '@mantine/core';
import { formatDate, formatDateTime, getReferenceString } from '@medplum/core';
import type { Appointment, Patient } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { IconCalendar, IconClock } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';

export function PatientAppointmentsPage(): JSX.Element {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient;
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    const ref = getReferenceString(patient);
    medplum
      .searchResources('Appointment', { patient: ref, _sort: '-date', _count: '50' })
      .then(setAppointments)
      .catch(console.error);
  }, [medplum, patient]);

  const now = new Date().toISOString();
  const upcoming = appointments.filter((a) => a.start && a.start >= now && a.status !== 'cancelled');
  const past = appointments.filter((a) => !a.start || a.start < now || a.status === 'cancelled');

  return (
    <Stack gap="lg" p="xl" maw={900} mx="auto">
      <Title order={2}>My Appointments</Title>

      <Card withBorder shadow="xs" padding="md">
        <Group gap="xs" mb="sm">
          <IconCalendar size={20} color="#1971c2" />
          <Title order={4}>Upcoming</Title>
        </Group>
        {upcoming.length === 0 ? (
          <Text c="dimmed" size="sm">
            No upcoming appointments. Contact your provider to schedule.
          </Text>
        ) : (
          <Stack gap="sm">
            {upcoming.map((appt, i) => (
              <Card key={i} withBorder padding="sm" bg="blue.0">
                <Group justify="space-between">
                  <div>
                    <Text fw={500}>
                      {appt.serviceType?.[0]?.coding?.[0]?.display || 'Appointment'}
                    </Text>
                    <Group gap="xs" mt={4}>
                      <IconClock size={14} />
                      <Text size="sm" c="dimmed">
                        {appt.start ? formatDateTime(appt.start) : 'TBD'}
                      </Text>
                    </Group>
                    {appt.participant?.map((p, j) =>
                      p.actor?.display ? (
                        <Text key={j} size="sm" c="dimmed">
                          with {p.actor.display}
                        </Text>
                      ) : null
                    )}
                  </div>
                  <Badge color="green">{appt.status}</Badge>
                </Group>
              </Card>
            ))}
          </Stack>
        )}
      </Card>

      {past.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconCalendar size={20} color="#868e96" />
            <Title order={4}>Past Appointments</Title>
          </Group>
          <Stack gap="sm">
            {past.map((appt, i) => (
              <Group key={i} justify="space-between" p="xs" style={{ borderBottom: '1px solid #e9ecef' }}>
                <div>
                  <Text size="sm">{appt.serviceType?.[0]?.coding?.[0]?.display || 'Appointment'}</Text>
                  <Text size="xs" c="dimmed">
                    {appt.start ? formatDate(appt.start) : 'Unknown date'}
                  </Text>
                </div>
                <Badge size="sm" color="gray">
                  {appt.status}
                </Badge>
              </Group>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
