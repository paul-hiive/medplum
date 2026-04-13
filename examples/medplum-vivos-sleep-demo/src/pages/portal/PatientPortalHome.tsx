// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Badge, Button, Card, Grid, Group, Stack, Text, Title, Divider, ActionIcon } from '@mantine/core';
import { formatDate, formatObservationValue, getReferenceString } from '@medplum/core';
import type { Appointment, CarePlan, Condition, Observation, Patient, Resource } from '@medplum/fhirtypes';
import { ResourceAvatar, useMedplum, useMedplumProfile } from '@medplum/react';
import {
  IconCalendar,
  IconDownload,
  IconHeartbeat,
  IconStethoscope,
  IconClipboardHeart,
  IconChevronRight,
} from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import type { JSX } from 'react';
import { useNavigate } from 'react-router';

function getSeverityColor(severity: string): string {
  if (severity === 'Severe') {
    return 'red';
  }
  if (severity === 'Moderate') {
    return 'orange';
  }
  return 'blue';
}

export function PatientPortalHome(): JSX.Element {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient;
  const navigate = useNavigate();
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [carePlans, setCarePlans] = useState<CarePlan[]>([]);

  useEffect(() => {
    const ref = getReferenceString(patient);
    medplum.searchResources('Condition', { patient: ref }).then(setConditions).catch(console.error);
    medplum
      .searchResources('Observation', { patient: ref, _sort: '-date', _count: '5' })
      .then(setObservations)
      .catch(console.error);
    medplum
      .searchResources('Appointment', { patient: ref, _sort: '-date', _count: '5' })
      .then(setAppointments)
      .catch(console.error);
    medplum.searchResources('CarePlan', { patient: ref }).then(setCarePlans).catch(console.error);
  }, [medplum, patient]);

  const handleDownload = useCallback(async (): Promise<void> => {
    const ref = getReferenceString(patient);
    const [dlConditions, dlObs, dlCoverage, dlCarePlans, dlAssessments] = await Promise.all([
      medplum.searchResources('Condition', { patient: ref }),
      medplum.searchResources('Observation', { patient: ref, _sort: '-date' }),
      medplum.searchResources('Coverage', { beneficiary: ref }),
      medplum.searchResources('CarePlan', { patient: ref }),
      medplum.searchResources('QuestionnaireResponse', { subject: ref }),
    ]);
    const allResources: Resource[] = [patient, ...dlConditions, ...dlObs, ...dlCoverage, ...dlCarePlans, ...dlAssessments];
    const bundle = {
      resourceType: 'Bundle',
      type: 'collection',
      timestamp: new Date().toISOString(),
      total: allResources.length,
      entry: allResources.map((r) => ({
        resource: r,
        fullUrl: `${r.resourceType}/${r.id}`,
      })),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/fhir+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${patient.name?.[0]?.family || 'patient'}-health-record.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [medplum, patient]);

  const firstName = patient.name?.[0]?.given?.[0] || 'there';

  return (
    <Stack gap="lg" p="xl" maw={900} mx="auto">
      {/* Welcome banner */}
      <Card withBorder shadow="sm" padding="lg" radius="md" style={{ background: 'linear-gradient(135deg, #e7f5ff 0%, #f3f0ff 100%)' }}>
        <Group justify="space-between">
          <Group>
            <ResourceAvatar value={patient} size={60} radius="xl" />
            <div>
              <Title order={2}>Welcome back, {firstName}</Title>
              <Text c="dimmed" size="sm">
                Here's a summary of your health information
              </Text>
            </div>
          </Group>
          <Button
            leftSection={<IconDownload size={16} />}
            variant="light"
            color="violet"
            onClick={() => handleDownload().catch(console.error)}
          >
            Download My Record
          </Button>
        </Group>
      </Card>

      <Grid>
        {/* Upcoming Appointments */}
        <Grid.Col span={6}>
          <Card withBorder shadow="xs" padding="md" h="100%">
            <Group gap="xs" mb="sm">
              <IconCalendar size={20} color="#1971c2" />
              <Title order={4}>Upcoming Appointments</Title>
            </Group>
            {appointments.length === 0 ? (
              <Text c="dimmed" size="sm">
                No upcoming appointments
              </Text>
            ) : (
              <Stack gap="xs">
                {appointments
                  .filter((a) => a.status !== 'cancelled')
                  .slice(0, 3)
                  .map((appt, i) => (
                    <Group key={i} justify="space-between">
                      <div>
                        <Text size="sm" fw={500}>
                          {appt.serviceType?.[0]?.coding?.[0]?.display || 'Appointment'}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {appt.start ? formatDate(appt.start) : 'TBD'}
                        </Text>
                      </div>
                      <Badge size="sm" color={appt.status === 'booked' ? 'green' : 'gray'}>
                        {appt.status}
                      </Badge>
                    </Group>
                  ))}
              </Stack>
            )}
          </Card>
        </Grid.Col>

        {/* Active Conditions */}
        <Grid.Col span={6}>
          <Card withBorder shadow="xs" padding="md" h="100%">
            <Group gap="xs" mb="sm">
              <IconStethoscope size={20} color="#e03131" />
              <Title order={4}>My Diagnoses</Title>
            </Group>
            {conditions.length === 0 ? (
              <Text c="dimmed" size="sm">
                No active diagnoses
              </Text>
            ) : (
              <Stack gap="xs">
                {conditions.map((c, i) => (
                  <Group key={i} justify="space-between">
                    <Text size="sm">{c.code?.coding?.[0]?.display || c.code?.text || 'Unknown'}</Text>
                    {c.severity?.coding?.[0]?.display && (
                      <Badge
                        size="sm"
                        color={getSeverityColor(c.severity.coding[0].display)}
                      >
                        {c.severity.coding[0].display}
                      </Badge>
                    )}
                  </Group>
                ))}
              </Stack>
            )}
          </Card>
        </Grid.Col>

        {/* Recent Results */}
        <Grid.Col span={6}>
          <Card
            withBorder
            shadow="xs"
            padding="md"
            h="100%"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/portal/health-record')?.catch(console.error)}
          >
            <Group gap="xs" mb="sm" justify="space-between">
              <Group gap="xs">
                <IconHeartbeat size={20} color="#2f9e44" />
                <Title order={4}>Recent Results</Title>
              </Group>
              <ActionIcon variant="subtle" size="sm">
                <IconChevronRight size={16} />
              </ActionIcon>
            </Group>
            {observations.length === 0 ? (
              <Text c="dimmed" size="sm">
                No results yet
              </Text>
            ) : (
              <Stack gap="xs">
                {observations.slice(0, 4).map((obs, i) => (
                  <Group key={i} justify="space-between">
                    <Text size="sm">{obs.code?.coding?.[0]?.display || obs.code?.text || 'Measurement'}</Text>
                    <Text size="sm" fw={500}>
                      {formatObservationValue(obs)}
                    </Text>
                  </Group>
                ))}
              </Stack>
            )}
          </Card>
        </Grid.Col>

        {/* Treatment Plan */}
        <Grid.Col span={6}>
          <Card withBorder shadow="xs" padding="md" h="100%">
            <Group gap="xs" mb="sm">
              <IconClipboardHeart size={20} color="#7048e8" />
              <Title order={4}>My Treatment Plan</Title>
            </Group>
            {carePlans.length === 0 ? (
              <Text c="dimmed" size="sm">
                No active treatment plans
              </Text>
            ) : (
              <Stack gap="xs">
                {carePlans.map((cp, i) => (
                  <div key={i}>
                    <Text size="sm" fw={500}>
                      {cp.title || 'Treatment Plan'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      Status: {cp.status}
                    </Text>
                    {cp.period?.start && (
                      <Text size="xs" c="dimmed">
                        Started: {formatDate(cp.period.start)}
                      </Text>
                    )}
                    {cp.activity && cp.activity.length > 0 && (
                      <>
                        <Divider my="xs" />
                        {cp.activity.map((a, j) => (
                          <Group key={j} gap="xs">
                            <Badge size="xs" color={a.detail?.status === 'in-progress' ? 'blue' : 'gray'}>
                              {a.detail?.status || 'planned'}
                            </Badge>
                            <Text size="xs">{a.detail?.description || 'Activity'}</Text>
                          </Group>
                        ))}
                      </>
                    )}
                  </div>
                ))}
              </Stack>
            )}
          </Card>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
