// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Badge, Card, Group, Stack, Table, Text, Title } from '@mantine/core';
import { formatDate, formatObservationValue, getReferenceString } from '@medplum/core';
import type {
  Condition,
  Observation,
  Patient,
  QuestionnaireResponse,
  QuestionnaireResponseItem,
} from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { IconHeartbeat, IconStethoscope, IconFileCheck } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';

function getSeverityColor(severity: string): string {
  if (severity === 'Severe') {
    return 'red';
  }
  if (severity === 'Moderate') {
    return 'orange';
  }
  return 'blue';
}

export function PatientHealthRecord(): JSX.Element {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient;
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [assessments, setAssessments] = useState<QuestionnaireResponse[]>([]);

  useEffect(() => {
    const ref = getReferenceString(patient);
    medplum.searchResources('Condition', { patient: ref }).then(setConditions).catch(console.error);
    medplum
      .searchResources('Observation', { patient: ref, _sort: '-date' })
      .then(setObservations)
      .catch(console.error);
    medplum
      .searchResources('QuestionnaireResponse', { subject: ref, _sort: '-_lastUpdated' })
      .then(setAssessments)
      .catch(console.error);
  }, [medplum, patient]);

  return (
    <Stack gap="lg" p="xl" maw={900} mx="auto">
      <Title order={2}>My Health Record</Title>

      {/* Conditions */}
      <Card withBorder shadow="xs" padding="md">
        <Group gap="xs" mb="sm">
          <IconStethoscope size={20} color="#e03131" />
          <Title order={4}>Diagnoses</Title>
        </Group>
        {conditions.length === 0 ? (
          <Text c="dimmed" size="sm">
            No diagnoses on file
          </Text>
        ) : (
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Condition</Table.Th>
                <Table.Th>Severity</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {conditions.map((c, i) => (
                <Table.Tr key={i}>
                  <Table.Td>{c.code?.coding?.[0]?.display || c.code?.text || 'Unknown'}</Table.Td>
                  <Table.Td>
                    {c.severity?.coding?.[0]?.display ? (
                      <Badge
                        size="sm"
                        color={getSeverityColor(c.severity.coding[0].display)}
                      >
                        {c.severity.coding[0].display}
                      </Badge>
                    ) : (
                      '—'
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Badge size="sm" color="gray">
                      {c.clinicalStatus?.coding?.[0]?.code || 'active'}
                    </Badge>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
        {conditions.some((c) => c.note?.length) && (
          <Stack gap="xs" mt="sm">
            {conditions
              .filter((c) => c.note?.length)
              .map((c, i) => (
                <Card key={i} withBorder padding="xs" bg="gray.0">
                  <Text size="xs" fw={500}>
                    {c.code?.coding?.[0]?.display}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {c.note?.[0]?.text}
                  </Text>
                </Card>
              ))}
          </Stack>
        )}
      </Card>

      {/* Clinical Measurements */}
      <Card withBorder shadow="xs" padding="md">
        <Group gap="xs" mb="sm">
          <IconHeartbeat size={20} color="#2f9e44" />
          <Title order={4}>Clinical Measurements</Title>
        </Group>
        {observations.length === 0 ? (
          <Text c="dimmed" size="sm">
            No measurements on file
          </Text>
        ) : (
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Measurement</Table.Th>
                <Table.Th>Value</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {observations.map((obs, i) => (
                <Table.Tr key={i}>
                  <Table.Td>{obs.code?.coding?.[0]?.display || obs.code?.text || 'Measurement'}</Table.Td>
                  <Table.Td fw={500}>{formatObservationValue(obs)}</Table.Td>
                  <Table.Td>{obs.effectiveDateTime ? formatDate(obs.effectiveDateTime) : '—'}</Table.Td>
                  <Table.Td>
                    {obs.interpretation?.[0]?.coding?.[0]?.display ? (
                      <Badge
                        size="sm"
                        color={obs.interpretation[0].coding[0].code === 'H' ? 'red' : 'green'}
                      >
                        {obs.interpretation[0].coding[0].display}
                      </Badge>
                    ) : (
                      <Badge size="sm" color="gray">
                        {obs.status}
                      </Badge>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      {/* Completed Assessments */}
      {assessments.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconFileCheck size={20} color="#7048e8" />
            <Title order={4}>Completed Assessments</Title>
          </Group>
          <Stack gap="md">
            {assessments.map((qr, i) => (
              <Card key={i} withBorder padding="sm">
                <Group justify="space-between" mb="xs">
                  <Text fw={500}>{qr.questionnaire?.split('|')[0] || 'Assessment'}</Text>
                  <Text size="xs" c="dimmed">
                    {qr.authored ? formatDate(qr.authored) : ''}
                  </Text>
                </Group>
                {qr.item && (
                  <Table withTableBorder withColumnBorders>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Question</Table.Th>
                        <Table.Th>Answer</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {flattenItems(qr.item).map((item, j) => (
                        <Table.Tr key={j}>
                          <Table.Td>{item.text}</Table.Td>
                          <Table.Td>
                            {item.answer?.[0]?.valueString ||
                              item.answer?.[0]?.valueInteger?.toString() ||
                              item.answer?.[0]?.valueCoding?.display ||
                              item.answer?.[0]?.valueBoolean?.toString() ||
                              item.answer?.[0]?.valueDate ||
                              '—'}
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                )}
              </Card>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}

function flattenItems(items: QuestionnaireResponseItem[]): QuestionnaireResponseItem[] {
  const result: QuestionnaireResponseItem[] = [];
  for (const item of items) {
    if (item.answer?.length) {
      result.push(item);
    }
    if (item.item) {
      result.push(...flattenItems(item.item));
    }
  }
  return result;
}
