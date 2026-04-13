// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Badge, Card, Code, Group, ScrollArea, Stack, Switch, Text, Title, Table } from '@mantine/core';

import type { Condition, Observation, CarePlan, Patient, Coverage, QuestionnaireResponse, QuestionnaireResponseItem, Resource } from '@medplum/fhirtypes';
import { useMedplum } from '@medplum/react';
import { IconBraces, IconHeartbeat, IconStethoscope, IconClipboardHeart, IconShieldCheck, IconFileCheck } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';

interface ClinicalSummaryProps {
  patient: Patient;
}

export function ClinicalSummary({ patient }: ClinicalSummaryProps): JSX.Element {
  const medplum = useMedplum();
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [carePlans, setCarePlans] = useState<CarePlan[]>([]);
  const [coverages, setCoverages] = useState<Coverage[]>([]);
  const [assessments, setAssessments] = useState<QuestionnaireResponse[]>([]);
  const [showFhir, setShowFhir] = useState(false);

  useEffect(() => {
    if (!patient.id) return;
    const patientRef = `Patient/${patient.id}`;

    medplum.searchResources('Condition', { patient: patientRef }).then(setConditions).catch(console.error);
    medplum.searchResources('Observation', { patient: patientRef, _sort: '-date' }).then(setObservations).catch(console.error);
    medplum.searchResources('CarePlan', { patient: patientRef }).then(setCarePlans).catch(console.error);
    medplum.searchResources('Coverage', { beneficiary: patientRef }).then(setCoverages).catch(console.error);
    medplum.searchResources('QuestionnaireResponse', { subject: patientRef, _sort: '-_lastUpdated' }).then(setAssessments).catch(console.error);
  }, [medplum, patient.id]);

  if (showFhir) {
    const allResources: Resource[] = [patient, ...conditions, ...observations, ...coverages, ...carePlans, ...assessments];
    const bundle = {
      resourceType: 'Bundle',
      type: 'collection',
      total: allResources.length,
      entry: allResources.map((r) => ({
        resource: r,
        fullUrl: `${r.resourceType}/${r.id}`,
      })),
    };

    return (
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap="xs">
            <IconBraces size={20} color="#7048e8" />
            <Title order={4}>FHIR R4 Bundle</Title>
            <Badge color="violet" variant="light" size="sm">
              {allResources.length} resources
            </Badge>
          </Group>
          <Switch
            label="View as FHIR"
            checked={showFhir}
            onChange={(e) => setShowFhir(e.currentTarget.checked)}
            color="violet"
          />
        </Group>
        <Card withBorder shadow="xs" padding={0} style={{ background: '#1a1b26' }}>
          <ScrollArea h={600} p="md">
            <Code block style={{ background: 'transparent', color: '#c0caf5', fontSize: 12, whiteSpace: 'pre' }}>
              {JSON.stringify(bundle, null, 2)}
            </Code>
          </ScrollArea>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Switch
          label="View as FHIR"
          checked={showFhir}
          onChange={(e) => setShowFhir(e.currentTarget.checked)}
          color="violet"
        />
      </Group>
      {/* Conditions */}
      {conditions.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconStethoscope size={20} color="#e03131" />
            <Title order={4}>Diagnoses</Title>
          </Group>
          <Stack gap="xs">
            {conditions.map((c, i) => (
              <Group key={i} justify="space-between">
                <Text>{c.code?.coding?.[0]?.display || c.code?.text || 'Unknown'}</Text>
                <Group gap="xs">
                  {c.severity?.coding?.[0]?.display && (
                    <Badge
                      color={c.severity.coding[0].display === 'Severe' ? 'red' : c.severity.coding[0].display === 'Moderate' ? 'orange' : 'blue'}
                      variant="light"
                    >
                      {c.severity.coding[0].display}
                    </Badge>
                  )}
                  <Badge color="gray" variant="light">
                    {c.clinicalStatus?.coding?.[0]?.code || 'active'}
                  </Badge>
                </Group>
              </Group>
            ))}
            {conditions.some((c) => c.note?.[0]?.text) && (
              <Text size="sm" c="dimmed" mt="xs" style={{ fontStyle: 'italic' }}>
                {conditions.find((c) => c.note?.[0]?.text)?.note?.[0]?.text}
              </Text>
            )}
          </Stack>
        </Card>
      )}

      {/* Key Observations */}
      {observations.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconHeartbeat size={20} color="#1971c2" />
            <Title order={4}>Clinical Measurements</Title>
          </Group>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Measure</Table.Th>
                <Table.Th>Value</Table.Th>
                <Table.Th>Date</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {observations.map((obs, i) => {
                const display = obs.code?.text || obs.code?.coding?.[0]?.display || '';
                const value = obs.valueQuantity
                  ? `${obs.valueQuantity.value} ${obs.valueQuantity.unit || ''}`
                  : obs.valueString || '';
                const interp = obs.interpretation?.[0]?.text || obs.interpretation?.[0]?.coding?.[0]?.display || '';
                const date = obs.effectiveDateTime
                  ? new Date(obs.effectiveDateTime).toLocaleDateString()
                  : '';

                return (
                  <Table.Tr key={i}>
                    <Table.Td>
                      <Text fw={500}>{display}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4}>
                        <Text>{value}</Text>
                        {interp && (
                          <Badge size="xs" color={interp.toLowerCase().includes('high') ? 'red' : 'blue'} variant="light">
                            {interp}
                          </Badge>
                        )}
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">{date}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge size="sm" color="green" variant="light">{obs.status}</Badge>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
          {observations.some((o) => o.note?.[0]?.text) && (
            <Text size="sm" c="dimmed" mt="xs" style={{ fontStyle: 'italic' }}>
              {observations.find((o) => o.note?.[0]?.text)?.note?.[0]?.text}
            </Text>
          )}
        </Card>
      )}

      {/* Insurance / Coverage */}
      {coverages.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconShieldCheck size={20} color="#2f9e44" />
            <Title order={4}>Insurance</Title>
          </Group>
          <Stack gap="xs">
            {coverages.map((cov, i) => (
              <Group key={i} justify="space-between">
                <div>
                  <Text fw={500}>{cov.payor?.[0]?.display || 'Unknown Payor'}</Text>
                  <Text size="sm" c="dimmed">
                    ID: {cov.subscriberId}
                    {cov.class?.find((c) => c.type?.coding?.[0]?.code === 'plan')?.value
                      ? ` · Plan: ${cov.class.find((c) => c.type?.coding?.[0]?.code === 'plan')?.value}`
                      : ''}
                  </Text>
                </div>
                <Badge color="green" variant="light">{cov.status}</Badge>
              </Group>
            ))}
          </Stack>
        </Card>
      )}

      {/* Care Plans */}
      {carePlans.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconClipboardHeart size={20} color="#7048e8" />
            <Title order={4}>Treatment Plans</Title>
          </Group>
          <Stack gap="xs">
            {carePlans.map((cp, i) => (
              <div key={i}>
                <Group justify="space-between">
                  <Text fw={500}>{cp.title || 'Care Plan'}</Text>
                  <Badge color={cp.status === 'active' ? 'green' : 'gray'} variant="light">{cp.status}</Badge>
                </Group>
                {cp.description && <Text size="sm" c="dimmed" mt={4}>{cp.description}</Text>}
                {cp.activity && cp.activity.length > 0 && (
                  <Stack gap={2} mt="xs">
                    {cp.activity.map((act, j) => (
                      <Group key={j} gap="xs">
                        <Badge
                          size="xs"
                          color={
                            act.detail?.status === 'completed' ? 'green' :
                            act.detail?.status === 'in-progress' ? 'blue' : 'gray'
                          }
                          variant="filled"
                          style={{ minWidth: 80, textAlign: 'center' }}
                        >
                          {act.detail?.status}
                        </Badge>
                        <Text size="sm">{act.detail?.description}</Text>
                      </Group>
                    ))}
                  </Stack>
                )}
              </div>
            ))}
          </Stack>
        </Card>
      )}

      {/* Completed Assessments */}
      {assessments.length > 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Group gap="xs" mb="sm">
            <IconFileCheck size={20} color="#e8590c" />
            <Title order={4}>Completed Assessments</Title>
          </Group>
          <Stack gap="md">
            {assessments.map((qr, i) => {
              const date = qr.authored ? new Date(qr.authored).toLocaleDateString() : qr.meta?.lastUpdated ? new Date(qr.meta.lastUpdated).toLocaleDateString() : '';
              const title = qr.questionnaire ? qr.questionnaire.split('/').pop()?.replace(/-/g, ' ') : 'Assessment';
              return (
                <div key={i}>
                  <Group justify="space-between" mb="xs">
                    <Text fw={600} tt="capitalize">{title}</Text>
                    <Group gap="xs">
                      <Text size="sm" c="dimmed">{date}</Text>
                      <Badge color="green" variant="light">{qr.status}</Badge>
                    </Group>
                  </Group>
                  <AssessmentAnswers items={qr.item} />
                </div>
              );
            })}
          </Stack>
        </Card>
      )}

      {conditions.length === 0 && observations.length === 0 && coverages.length === 0 && carePlans.length === 0 && assessments.length === 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Text c="dimmed">No clinical data on file. Complete an intake form or sleep assessment to populate this chart.</Text>
        </Card>
      )}
    </Stack>
  );
}

function AssessmentAnswers({ items }: { items?: QuestionnaireResponseItem[] }): JSX.Element | null {
  if (!items || items.length === 0) return null;

  return (
    <Table striped size="sm">
      <Table.Tbody>
        {items.flatMap((item) => {
          if (item.item) {
            return item.item.map((sub, j) => {
              const answer = sub.answer?.[0];
              let value = '';
              if (answer?.valueString) value = answer.valueString;
              else if (answer?.valueDate) value = answer.valueDate;
              else if (answer?.valueBoolean !== undefined) value = answer.valueBoolean ? 'Yes' : 'No';
              else if (answer?.valueCoding) value = answer.valueCoding.display || answer.valueCoding.code || '';
              else if (answer?.valueDecimal !== undefined) value = String(answer.valueDecimal);
              else if (answer?.valueInteger !== undefined) value = String(answer.valueInteger);

              if (!value && !sub.item) return null;

              return (
                <Table.Tr key={`${item.linkId}-${j}`}>
                  <Table.Td style={{ width: '60%' }}>
                    <Text size="sm">{sub.text || sub.linkId}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={500}>{value}</Text>
                  </Table.Td>
                </Table.Tr>
              );
            }).filter(Boolean);
          }
          return [];
        })}
      </Table.Tbody>
    </Table>
  );
}
