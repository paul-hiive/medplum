// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

// Minimal type declarations for \@medplum/react-hooks.
// Used during build when \@medplum/react-hooks dist types are not available.
declare module '@medplum/react-hooks' {
  import type { Resource } from '@medplum/fhirtypes';

  interface MedplumClient {
    searchResources<T extends Resource = Resource>(
      resourceType: T['resourceType'],
      query?: Record<string, string>
    ): Promise<T[]>;
    createResource<T extends Resource = Resource>(resource: T): Promise<T>;
  }

  /**
   * Returns the MedplumClient instance from context.
   * @returns The MedplumClient.
   */
  export function useMedplum(): MedplumClient;
}
