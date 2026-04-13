// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Button, LoadingOverlay } from '@mantine/core';
import { showNotification } from '@mantine/notifications';
import { capitalize, isOk, normalizeErrorString } from '@medplum/core';
import type { MedplumClient } from '@medplum/core';
import type { Bundle } from '@medplum/fhirtypes';
import { Document, useMedplum } from '@medplum/react';
import { IconCircleCheck, IconCircleOff } from '@tabler/icons-react';
import { useCallback, useState } from 'react';
import type { JSX } from 'react';
import { useNavigate, useParams } from 'react-router';

import valuesetsData from '../../data/core/valuesets.json';
import intakeQuestionnaireData from '../../data/core/vivos-sleep-intake-questionnaire.json';
import sleepAssessmentData from '../../data/core/vivos-sleep-assessment.json';
import exampleData from '../../data/example/example-data.json';

type UploadFunction = (medplum: MedplumClient) => Promise<void>;

export function UploadDataPage(): JSX.Element {
  const medplum = useMedplum();
  const navigate = useNavigate();
  const [pageDisabled, setPageDisabled] = useState<boolean>(false);

  const { dataType } = useParams();
  const dataTypeDisplay = dataType ? capitalize(dataType) : '';

  const handleUpload = useCallback(() => {
    setPageDisabled(true);
    let uploadFunction: UploadFunction;
    switch (dataType) {
      case 'core':
        uploadFunction = uploadCoreData;
        break;
      case 'questionnaire':
        uploadFunction = uploadQuestionnaires;
        break;
      case 'example':
        uploadFunction = uploadExampleData;
        break;
      default:
        throw new Error(`Invalid upload type: ${dataType}`);
    }

    uploadFunction(medplum)
      .then(() => navigate('/'))
      .catch((error) => {
        showNotification({
          color: 'red',
          icon: <IconCircleOff />,
          title: 'Error',
          message: normalizeErrorString(error),
        });
      })
      .finally(() => setPageDisabled(false));
  }, [medplum, dataType, navigate]);

  return (
    <Document>
      <LoadingOverlay visible={pageDisabled} />
      <Button disabled={pageDisabled} onClick={handleUpload}>
        Upload {dataTypeDisplay} data
      </Button>
    </Document>
  );
}

async function uploadCoreData(medplum: MedplumClient): Promise<void> {
  const batch = valuesetsData as Bundle;
  const result = await medplum.executeBatch(batch);

  if (result.entry?.every((entry) => entry.response?.outcome && isOk(entry.response?.outcome))) {
    showNotification({
      icon: <IconCircleCheck />,
      title: 'Success',
      message: 'Uploaded Core ValueSets',
    });
  } else {
    throw new Error('Error uploading core data');
  }
}

async function uploadQuestionnaires(medplum: MedplumClient): Promise<void> {
  const batch1 = intakeQuestionnaireData as Bundle;
  const result1 = await medplum.executeBatch(batch1);

  const batch2 = sleepAssessmentData as Bundle;
  const result2 = await medplum.executeBatch(batch2);

  if (
    result1.entry?.every((entry) => entry.response?.outcome && isOk(entry.response?.outcome)) &&
    result2.entry?.every((entry) => entry.response?.outcome && isOk(entry.response?.outcome))
  ) {
    showNotification({
      icon: <IconCircleCheck />,
      title: 'Success',
      message: 'Uploaded Questionnaires',
    });
  } else {
    throw new Error('Error uploading questionnaire data');
  }
}

async function uploadExampleData(medplum: MedplumClient): Promise<void> {
  const batch = exampleData as Bundle;
  const result = await medplum.executeBatch(batch);

  if (result.entry?.every((entry) => entry.response?.outcome && isOk(entry.response?.outcome))) {
    showNotification({
      icon: <IconCircleCheck />,
      title: 'Success',
      message: 'Uploaded Example Data',
    });
  } else {
    throw new Error('Error uploading example data');
  }
}
