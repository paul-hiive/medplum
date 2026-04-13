// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Anchor, Button, List, Stack, Text, Title } from '@mantine/core';
import { Document } from '@medplum/react';
import type { JSX } from 'react';
import { Link } from 'react-router';

export function LandingPage(): JSX.Element {
  return (
    <Document width={600}>
      <Stack align="center" gap="lg">
        <Title order={1} fz={36}>
          Hiive Care EHR
        </Title>
        <Title order={2} fz={20} c="dimmed">
          Sleep Apnea Practice Management Demo
        </Title>
        <Text ta="center">
          This demo showcases a modern EHR built on Medplum for Vivos sleep apnea practices. It includes:
        </Text>
        <List spacing="xs" size="md" withPadding>
          <List.Item>Patient registration &amp; intake forms</List.Item>
          <List.Item>Sleep apnea screening questionnaire (STOP-BANG)</List.Item>
          <List.Item>Patient chart with clinical observations</List.Item>
          <List.Item>Appointment scheduling</List.Item>
          <List.Item>Automated workflow via FHIR Bots</List.Item>
        </List>
        <Text size="sm" c="dimmed">
          Sign in to your Medplum project to get started.{' '}
          <Anchor href="https://app.medplum.com/register">Register here</Anchor> if needed.
        </Text>
        <Button component={Link} to="/signin" size="lg" radius="xl">
          Sign In
        </Button>
      </Stack>
    </Document>
  );
}
