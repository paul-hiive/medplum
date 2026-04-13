// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Card, Group, Stack, Text, Title, Textarea, Button } from '@mantine/core';
import { showNotification } from '@mantine/notifications';
import { createReference, formatDateTime, getReferenceString, normalizeErrorString } from '@medplum/core';
import type { Communication, Patient, Practitioner } from '@medplum/fhirtypes';
import { useMedplum, useMedplumProfile } from '@medplum/react';
import { IconCircleCheck, IconCircleOff, IconMessage, IconSend } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { JSX } from 'react';

export function PatientMessagesPage(): JSX.Element {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient;
  const [messages, setMessages] = useState<Communication[]>([]);
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const ref = getReferenceString(patient);
    medplum
      .searchResources('Communication', {
        subject: ref,
        _sort: '-sent',
        _count: '50',
      })
      .then((comms) => {
        setMessages(comms);
        // Mark unread messages from providers as read
        for (const c of comms) {
          if (!c.sender?.reference?.startsWith('Patient/') && !c.received) {
            medplum
              .updateResource({ ...c, received: new Date().toISOString() })
              .catch(console.error);
          }
        }
      })
      .catch(console.error);

    medplum.searchResources('Practitioner', { _count: '10' }).then(setPractitioners).catch(console.error);
  }, [medplum, patient]);

  const sendMessage = async (): Promise<void> => {
    if (!newMessage.trim() || practitioners.length === 0) {
      return;
    }
    setSending(true);
    try {
      const msg = await medplum.createResource<Communication>({
        resourceType: 'Communication',
        status: 'completed',
        sender: createReference(patient),
        subject: createReference(patient),
        recipient: [createReference(practitioners[0])],
        sent: new Date().toISOString(),
        payload: [{ contentString: newMessage.trim() }],
      });
      setMessages((prev) => [msg, ...prev]);
      setNewMessage('');
      showNotification({
        icon: <IconCircleCheck />,
        title: 'Sent',
        message: 'Message sent to your care team',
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
  };

  return (
    <Stack gap="lg" p="xl" maw={900} mx="auto">
      <Title order={2}>Messages</Title>

      {/* Compose */}
      <Card withBorder shadow="xs" padding="md">
        <Title order={4} mb="sm">
          Send a message to your care team
        </Title>
        <Textarea
          placeholder="Type your message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.currentTarget.value)}
          minRows={3}
          mb="sm"
        />
        <Button
          leftSection={<IconSend size={16} />}
          onClick={sendMessage}
          loading={sending}
          disabled={!newMessage.trim()}
        >
          Send Message
        </Button>
      </Card>

      {/* Message history */}
      <Card withBorder shadow="xs" padding="md">
        <Group gap="xs" mb="sm">
          <IconMessage size={20} color="#1971c2" />
          <Title order={4}>Message History</Title>
        </Group>
        {messages.length === 0 ? (
          <Text c="dimmed" size="sm">
            No messages yet
          </Text>
        ) : (
          <Stack gap="sm">
            {messages.map((msg, i) => {
              const isFromPatient = msg.sender?.reference?.startsWith('Patient/');
              return (
                <Card
                  key={i}
                  withBorder
                  padding="sm"
                  bg={isFromPatient ? 'blue.0' : 'gray.0'}
                  ml={isFromPatient ? 'xl' : 0}
                  mr={isFromPatient ? 0 : 'xl'}
                >
                  <Group justify="space-between" mb={4}>
                    <Text size="xs" fw={500} c={isFromPatient ? 'blue' : 'dark'}>
                      {isFromPatient ? 'You' : msg.sender?.display || 'Care Team'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {msg.sent ? formatDateTime(msg.sent) : ''}
                    </Text>
                  </Group>
                  <Text size="sm">{msg.payload?.[0]?.contentString || ''}</Text>
                </Card>
              );
            })}
          </Stack>
        )}
      </Card>
    </Stack>
  );
}
