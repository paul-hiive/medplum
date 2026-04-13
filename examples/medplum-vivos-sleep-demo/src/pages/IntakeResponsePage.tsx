// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0
import { Stack, Text, Title } from '@mantine/core';
import type { TitleOrder } from '@mantine/core';
import { formatDate } from '@medplum/core';
import type { QuestionnaireResponseItem, QuestionnaireResponseItemAnswer } from '@medplum/fhirtypes';
import { CodeableConceptDisplay, Document, QuantityDisplay, RangeDisplay, useMedplum } from '@medplum/react';
import type { JSX } from 'react';
import { useParams } from 'react-router';

interface ItemDisplayProps {
  item: QuestionnaireResponseItem;
  order: TitleOrder;
}

function ItemDisplay({ item, order }: ItemDisplayProps): JSX.Element {
  const { text: title, answer, item: nestedAnswers } = item;

  function renderContent(): JSX.Element {
    if (answer && answer.length > 0) {
      return <AnswerDisplay answer={answer[0]} />;
    } else if (nestedAnswers && nestedAnswers.length > 0) {
      return (
        <>
          {nestedAnswers.map((nestedAnswer) => (
            <ItemDisplay key={nestedAnswer.id} item={nestedAnswer} order={Math.min(order + 1, 6) as TitleOrder} />
          ))}
        </>
      );
    } else {
      return <Text c="dimmed">No answer</Text>;
    }
  }

  return (
    <Stack>
      <Title order={order}>{title}</Title>
      <Stack key={item.linkId}>{renderContent()}</Stack>
    </Stack>
  );
}

interface AnswerDisplayProps {
  answer: QuestionnaireResponseItemAnswer;
}

function AnswerDisplay({ answer }: AnswerDisplayProps): JSX.Element {
  if (!answer) {
    throw new Error('No answer');
  }
  const [[key, value]] = Object.entries(answer);

  switch (key) {
    case 'valueInteger':
      return <Text>{value}</Text>;
    case 'valueQuantity':
      return <QuantityDisplay value={value} />;
    case 'valueString':
      return <Text>{value}</Text>;
    case 'valueCoding':
      return <CodeableConceptDisplay value={{ coding: [value] }} />;
    case 'valueRange':
      return <RangeDisplay value={value} />;
    case 'valueDateTime':
      return <Text>{formatDate(value)}</Text>;
    case 'valueBoolean':
      return <Text>{value ? 'True' : 'False'}</Text>;
    default:
      return <Text>{value.toString()}</Text>;
  }
}

export function IntakeResponsePage(): JSX.Element {
  const medplum = useMedplum();
  const { responseId = '' } = useParams();
  const questionnaireResponse = medplum.readResource('QuestionnaireResponse', responseId).read();

  return (
    <Document width={800}>
      <Title order={1} mb="lg">
        Patient Intake Response
      </Title>
      <Stack>
        {questionnaireResponse.item?.map((item) => (
          <ItemDisplay key={item.linkId} item={item} order={2} />
        ))}
      </Stack>
    </Document>
  );
}
