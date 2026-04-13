// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Badge, Button, Card, Group, Stack, Text, Textarea, Title } from '@mantine/core';
import { showNotification } from '@mantine/notifications';
import { createReference, formatDateTime, normalizeErrorString } from '@medplum/core';
import type { Communication, Patient } from '@medplum/fhirtypes';
import { ResourceAvatar, useMedplum, useMedplumProfile } from '@medplum/react';
import { IconCircleCheck, IconCircleOff, IconMessage, IconSend } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import type { JSX } from 'react';

export function MessagesPage(): JSX.Element {
  const medplum = useMedplum();
  const profile = useMedplumProfile();
  const [messages, setMessages] = useState<Communication[]>([]);
  const [replyTo, setReplyTo] = useState<Communication | undefined>(undefined);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [patients, setPatients] = useState<Record<string, Patient>>({});

  useEffect(() => {
    medplum
      .searchResources('Communication', { _sort: '-sent', _count: '50' })
      .then((comms) => {
        setMessages(comms);
        // Mark unread messages from patients as read
        for (const c of comms) {
          if (c.sender?.reference?.startsWith('Patient/') && !c.received) {
            medplum
              .updateResource({ ...c, received: new Date().toISOString() })
              .catch(console.error);
          }
        }
        // Fetch patient details for each unique patient reference
        const patientRefs = new Set<string>();
        for (const c of comms) {
          const subjectRef = c.subject?.reference;
          if (subjectRef?.startsWith('Patient/')) {
            patientRefs.add(subjectRef);
          }
        }
        for (const ref of patientRefs) {
          const id = ref.replace('Patient/', '');
          medplum
            .readResource('Patient', id)
            .then((p) => {
              setPatients((prev) => ({ ...prev, [ref]: p }));
            })
            .catch(console.error);
        }
      })
      .catch(console.error);
  }, [medplum]);

  const sendReply = useCallback(async (): Promise<void> => {
    if (!replyTo || !replyText.trim() || !profile) {
      return;
    }
    setSending(true);
    try {
      const msg = await medplum.createResource<Communication>({
        resourceType: 'Communication',
        status: 'completed',
        sender: createReference(profile),
        subject: replyTo.subject,
        recipient: replyTo.sender ? [replyTo.sender] : [],
        sent: new Date().toISOString(),
        payload: [{ contentString: replyText.trim() }],
      });
      setMessages((prev) => [msg, ...prev]);
      setReplyText('');
      setReplyTo(undefined);
      showNotification({
        icon: <IconCircleCheck />,
        title: 'Sent',
        message: 'Reply sent to patient',
      });
    } catch (err) {
      showNotification({
        icon: <IconCircleOff />,
        color: 'red',
        title: 'Error',
        message: normalizeErrorString(err),
      });
    }
    setSending(false);
  }, [medplum, profile, replyTo, replyText]);

  // Group messages by patient
  const messagesByPatient = new Map<string, Communication[]>();
  for (const msg of messages) {
    const key = msg.subject?.reference || 'unknown';
    if (!messagesByPatient.has(key)) {
      messagesByPatient.set(key, []);
    }
    messagesByPatient.get(key)?.push(msg);
  }

  return (
    <Stack gap="lg" p="xl" maw={900} mx="auto">
      <Group gap="xs">
        <IconMessage size={24} color="#1971c2" />
        <Title order={2}>Patient Messages</Title>
        {messages.length > 0 && (
          <Badge color="blue" size="lg">
            {messages.length}
          </Badge>
        )}
      </Group>

      {messages.length === 0 && (
        <Card withBorder shadow="xs" padding="md">
          <Text c="dimmed">No messages yet. Messages from patients will appear here.</Text>
        </Card>
      )}

      {Array.from(messagesByPatient.entries()).map(([patientRef, msgs]) => {
        const patient = patients[patientRef];
        const patientName = patient
          ? `${patient.name?.[0]?.given?.[0] || ''} ${patient.name?.[0]?.family || ''}`.trim()
          : patientRef;

        return (
          <Card key={patientRef} withBorder shadow="xs" padding="md">
            <Group gap="sm" mb="md">
              {patient && <ResourceAvatar value={patient} size={36} radius="xl" />}
              <div>
                <Text fw={600}>{patientName}</Text>
                <Text size="xs" c="dimmed">
                  {msgs.length} message{msgs.length !== 1 ? 's' : ''}
                </Text>
              </div>
            </Group>

            <Stack gap="sm">
              {msgs.map((msg, i) => {
                const isFromPatient = msg.sender?.reference?.startsWith('Patient/');
                return (
                  <Card
                    key={i}
                    withBorder
                    padding="sm"
                    bg={isFromPatient ? 'blue.0' : 'gray.0'}
                    ml={isFromPatient ? 0 : 'xl'}
                    mr={isFromPatient ? 'xl' : 0}
                  >
                    <Group justify="space-between" mb={4}>
                      <Text size="xs" fw={500} c={isFromPatient ? 'blue' : 'dark'}>
                        {isFromPatient ? patientName : 'You'}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {msg.sent ? formatDateTime(msg.sent) : ''}
                      </Text>
                    </Group>
                    <Text size="sm">{msg.payload?.[0]?.contentString || ''}</Text>
                    {isFromPatient && (
                      <Button
                        variant="subtle"
                        size="xs"
                        mt="xs"
                        onClick={() => setReplyTo(msg)}
                      >
                        Reply
                      </Button>
                    )}
                  </Card>
                );
              })}
            </Stack>

            {/* Reply box */}
            {replyTo?.subject?.reference === patientRef && (
              <Card withBorder padding="sm" mt="sm" bg="gray.0">
                <Text size="sm" fw={500} mb="xs">
                  Reply to {patientName}
                </Text>
                <Textarea
                  placeholder="Type your reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.currentTarget.value)}
                  minRows={2}
                  mb="xs"
                />
                <Group>
                  <Button
                    leftSection={<IconSend size={14} />}
                    size="xs"
                    onClick={() => sendReply().catch(console.error)}
                    loading={sending}
                    disabled={!replyText.trim()}
                  >
                    Send
                  </Button>
                  <Button
                    variant="subtle"
                    size="xs"
                    onClick={() => {
                      setReplyTo(undefined);
                      setReplyText('');
                    }}
                  >
                    Cancel
                  </Button>
                </Group>
              </Card>
            )}
          </Card>
        );
      })}
    </Stack>
  );
}
