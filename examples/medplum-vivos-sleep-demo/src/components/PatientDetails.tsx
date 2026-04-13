// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Tabs } from '@mantine/core';
import { showNotification } from '@mantine/notifications';
import { normalizeErrorString } from '@medplum/core';
import type { Patient, Resource } from '@medplum/fhirtypes';
import { Document, ResourceForm, ResourceHistoryTable, ResourceTable, useMedplum } from '@medplum/react';
import { IconCircleCheck, IconCircleOff } from '@tabler/icons-react';
import type { JSX } from 'react';
import { useNavigate } from 'react-router';
import { ClinicalSummary } from './ClinicalSummary';
import { PatientObservations } from './PatientObservations';
import { PatientAppointments } from './PatientAppointments';

interface PatientDetailsProps {
  patient: Patient;
  onChange: (patient: Patient) => void;
}

export function PatientDetails(props: PatientDetailsProps): JSX.Element {
  const medplum = useMedplum();
  const navigate = useNavigate();
  const id = props.patient.id;

  const tabs = [
    ['chart', 'Chart'],
    ['details', 'Demographics'],
    ['edit', 'Edit'],
    ['observations', 'All Observations'],
    ['appointments', 'Appointments'],
    ['history', 'History'],
  ];

  const tab = window.location.pathname.split('/').pop();
  const currentTab = tab && tabs.map((t) => t[0]).includes(tab) ? tab : tabs[0][0];

  function handleTabChange(newTab: string | null): void {
    navigate(`/Patient/${id}/${newTab ?? ''}`)?.catch(console.error);
  }

  function handlePatientEdit(resource: Resource): void {
    medplum
      .updateResource(resource)
      .then((patient: Resource) => {
        props.onChange(patient as Patient);
        showNotification({
          icon: <IconCircleCheck />,
          title: 'Success',
          message: 'Patient updated',
        });
        navigate(`/Patient/${id}/details`)?.catch(console.error);
        window.scrollTo(0, 0);
      })
      .catch((err: unknown) => {
        showNotification({
          color: 'red',
          icon: <IconCircleOff />,
          title: 'Error',
          message: normalizeErrorString(err as Error),
        });
      });
  }

  return (
    <Document>
      <Tabs value={currentTab.toLowerCase()} onChange={handleTabChange}>
        <Tabs.List mb="xs">
          {tabs.map((tab) => (
            <Tabs.Tab value={tab[0]} key={tab[0]}>
              {tab[1]}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value="chart">
          <ClinicalSummary patient={props.patient} />
        </Tabs.Panel>
        <Tabs.Panel value="details">
          <ResourceTable key={`Patient/${id}`} value={props.patient} ignoreMissingValues={true} />
        </Tabs.Panel>
        <Tabs.Panel value="edit">
          <ResourceForm defaultValue={props.patient} onSubmit={handlePatientEdit} />
        </Tabs.Panel>
        <Tabs.Panel value="history">
          <ResourceHistoryTable resourceType="Patient" id={id} />
        </Tabs.Panel>
        <Tabs.Panel value="observations">
          <PatientObservations patient={props.patient} />
        </Tabs.Panel>
        <Tabs.Panel value="appointments">
          <PatientAppointments patient={props.patient} />
        </Tabs.Panel>
      </Tabs>
    </Document>
  );
}
