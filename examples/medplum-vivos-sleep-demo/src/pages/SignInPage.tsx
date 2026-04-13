// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Title } from '@mantine/core';
import { SignInForm } from '@medplum/react';
import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { getConfig } from '../config';

export function SignInPage(): JSX.Element {
  const navigate = useNavigate();
  return (
    <SignInForm
      onSuccess={() => navigate('/')?.catch(console.error)}
      clientId={getConfig().clientId}
      projectId={getConfig().projectId}
    >
      <Title order={2}>Hiive Care – Sign In</Title>
    </SignInForm>
  );
}
