// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import type { Patient, Questionnaire } from '@medplum/fhirtypes';
import { AppShell, ErrorBoundary, Loading, useMedplum, useMedplumProfile } from '@medplum/react';
import {
  IconCalendar,
  IconClipboardHeart,
  IconDatabaseImport,
  IconFileText,
  IconHome,
  IconMessage,
  IconPencil,
  IconQuestionMark,
  IconStethoscope,
  IconUser,
} from '@tabler/icons-react';
import { Suspense, useEffect, useState } from 'react';
import type { JSX } from 'react';
import { Route, Routes } from 'react-router';
import { IntakeFormPage } from './pages/IntakeFormPage';
import { IntakeResponsePage } from './pages/IntakeResponsePage';
import { LandingPage } from './pages/LandingPage';
import { MessagesPage } from './pages/MessagesPage';
import { PatientPage } from './pages/PatientPage';
import { ResourcePage } from './pages/ResourcePage';
import { SchedulePage } from './pages/SchedulePage';
import { SearchPage } from './pages/SearchPage';
import { SignInPage } from './pages/SignInPage';
import { UploadDataPage } from './pages/UploadDataPage';
import { PatientPortalHome } from './pages/portal/PatientPortalHome';
import { PatientHealthRecord } from './pages/portal/PatientHealthRecord';
import { PatientAppointmentsPage } from './pages/portal/PatientAppointmentsPage';
import { PatientMessagesPage } from './pages/portal/PatientMessagesPage';
import { PatientSleepAssessment } from './pages/portal/PatientSleepAssessment';
import { IntakeQuestionnaireContext } from './Questionnaire.context';

export function App(): JSX.Element | null {
  const medplum = useMedplum();
  const profile = useMedplumProfile();

  if (medplum.isLoading()) {
    return null;
  }

  // If logged in as a Patient, show patient portal
  if (profile?.resourceType === 'Patient') {
    return <PatientPortalApp />;
  }

  // Otherwise show the provider EHR
  return <ProviderApp />;
}

function PatientPortalApp(): JSX.Element {
  const medplum = useMedplum();
  const patient = useMedplumProfile() as Patient;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Auto-expand the sidebar
    localStorage['navbarOpen'] = 'true';
  }, []);

  useEffect(() => {
    if (!patient?.id) {
      return;
    }
    // Count messages from providers that haven't been read (no 'received' timestamp)
    medplum
      .searchResources('Communication', {
        subject: `Patient/${patient.id}`,
        _sort: '-sent',
        _count: '50',
      })
      .then((comms) => {
        const unread = comms.filter(
          (c) => !c.sender?.reference?.startsWith('Patient/') && !c.received
        );
        setUnreadCount(unread.length);
      })
      .catch(console.error);
  }, [medplum, patient]);

  return (
    <AppShell
      logo={<VivosLogo />}
      menus={[
        {
          title: 'My Portal',
          links: [
            { icon: <IconHome />, label: 'Dashboard', href: '/' },
            { icon: <IconClipboardHeart />, label: 'Sleep Assessment', href: '/portal/sleep-assessment' },
            { icon: <IconFileText />, label: 'Health Record', href: '/portal/health-record' },
            { icon: <IconCalendar />, label: 'Appointments', href: '/portal/appointments' },
            { icon: <IconMessage />, label: 'Messages', href: '/portal/messages', count: unreadCount || undefined },
          ],
        },
      ]}
    >
      <ErrorBoundary>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<PatientPortalHome />} />
            <Route path="/portal/sleep-assessment" element={<PatientSleepAssessment />} />
            <Route path="/portal/health-record" element={<PatientHealthRecord />} />
            <Route path="/portal/appointments" element={<PatientAppointmentsPage />} />
            <Route path="/portal/messages" element={<PatientMessagesPage />} />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="*" element={<PatientPortalHome />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
}

function ProviderApp(): JSX.Element {
  const medplum = useMedplum();
  const profile = useMedplumProfile();
  const [intakeQuestionnaire, setIntakeQuestionnaire] = useState<Questionnaire | undefined>(undefined);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (medplum.isLoading() || !profile) {
      return;
    }

    medplum
      .searchOne('Questionnaire', { name: 'vivos-sleep-intake' })
      .then((q: Questionnaire | undefined) => setIntakeQuestionnaire(q))
      .catch(console.error);

    // Count messages from patients that haven't been read (no 'received' timestamp)
    medplum
      .searchResources('Communication', { _sort: '-sent', _count: '50' })
      .then((comms) => {
        const unread = comms.filter(
          (c) => c.sender?.reference?.startsWith('Patient/') && !c.received
        );
        setUnreadCount(unread.length);
      })
      .catch(console.error);
  }, [medplum, profile]);

  return (
    <AppShell
      logo={<VivosLogo />}
      menus={[
        {
          title: 'Patient Charts',
          links: [
            { icon: <IconUser />, label: 'All Patients', href: '/Patient' },
            { icon: <IconStethoscope />, label: 'Encounters', href: '/Encounter' },
          ],
        },
        {
          title: 'Registration',
          links: [
            { icon: <IconPencil />, label: 'New Patient Intake', href: '/onboarding' },
            { icon: <IconClipboardHeart />, label: 'Sleep Assessment', href: '/sleep-assessment' },
          ],
        },
        {
          title: 'Scheduling',
          links: [
            { icon: <IconCalendar />, label: 'Appointments', href: '/schedule' },
            { icon: <IconMessage />, label: 'Messages', href: '/messages', count: unreadCount || undefined },
          ],
        },
        {
          title: 'Setup',
          links: [
            { icon: <IconDatabaseImport />, label: 'Upload Core Data', href: '/upload/core' },
            { icon: <IconQuestionMark />, label: 'Upload Questionnaires', href: '/upload/questionnaire' },
            { icon: <IconDatabaseImport />, label: 'Upload Sample Patients', href: '/upload/example' },
          ],
        },
      ]}
    >
      <IntakeQuestionnaireContext.Provider value={{ questionnaire: intakeQuestionnaire }}>
        <ErrorBoundary>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={profile ? <SearchPage /> : <LandingPage />} />
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/Patient/:id">
                <Route index element={<PatientPage />} />
                <Route path="*" element={<PatientPage />} />
              </Route>
              <Route path="/Patient/:patientId/intake/:responseId" element={<IntakeResponsePage />} />
              <Route path="/onboarding" element={<IntakeFormPage />} />
              <Route path="/sleep-assessment" element={<IntakeFormPage formName="vivos-sleep-assessment" />} />
              <Route path="/Patient/:patientId/sleep-assessment" element={<IntakeFormPage formName="vivos-sleep-assessment" />} />
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/:resourceType/:id">
                <Route index element={<ResourcePage />} />
                <Route path="*" element={<ResourcePage />} />
              </Route>
              <Route path="/:resourceType" element={<SearchPage />} />
              <Route path="/upload/:dataType" element={<UploadDataPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </IntakeQuestionnaireContext.Provider>
    </AppShell>
  );
}

function VivosLogo(): JSX.Element {
  return (
    <img src="/hiive-logo.png" alt="Hiive Health" style={{ height: 28 }} />
  );
}
