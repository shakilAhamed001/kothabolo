import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { CorrectionCard } from '@/components/correction-card';
import { Details } from '@/components/details';
import { Field } from '@/components/field';
import { RecordButton } from '@/components/record-button';
import { Screen } from '@/components/screen';
import { Loaded, Loading, Problem } from '@/components/state';
import { Body, Heading, Label, Title } from '@/components/typography';
import { card, colors } from '@/constants/theme';
import type { Completion } from '@/lib/client';
import { api } from '@/lib/session';
import { useAction, useLoad } from '@/lib/use-load';

export default function ChallengeScreen() {
  const today = useLoad(api.todaysChallenge);
  const history = useLoad(api.finishedChallenges);
  return (
    <Screen edges={['bottom']}>
      <Title>Daily challenge</Title>
      <Loaded result={today}>
        {({ challenge, completion }) => (
          <View style={card}>
            <Heading>{challenge.title}</Heading>
            <Body style={{ color: colors.ink }}>{challenge.instructions}</Body>
            {completion ? (
              <Feedback completion={completion} />
            ) : (
              <Answer
                seconds={challenge.seconds}
                onDone={(done) => {
                  today.setData({ challenge, completion: done });
                  history.reload();
                }}
              />
            )}
          </View>
        )}
      </Loaded>
      {history.data && history.data.length > 1 && (
        <View>
          <Heading>Earlier challenges</Heading>
          {history.data.slice(1).map((done) => (
            <Details key={done.day} title={`${done.challenge.title}, ${done.day}`}>
              <Feedback completion={done} />
            </Details>
          ))}
        </View>
      )}
    </Screen>
  );
}

function Answer({ seconds, onDone }: { seconds: number; onDone: (completion: Completion) => void }) {
  const [text, setText] = useState('');
  const { busy, error, run } = useAction();
  if (busy) return <Loading>The tutor is listening to your answer…</Loading>;
  return (
    <>
      <Body>Try to speak for about {seconds} seconds.</Body>
      {error !== '' && <Problem>{error}</Problem>}
      <RecordButton
        label="Record my answer"
        onRecording={(recording) => run(async () => onDone(await api.answerChallengeAloud(recording)))}
      />
      <Details title="I can’t speak now. Let me write.">
        <Field label="Your answer" multiline maxLength={1000} value={text} onChangeText={setText} />
        <Button
          look="soft"
          label="Send my answer"
          disabled={!text.trim()}
          onPress={() => run(async () => onDone(await api.answerChallenge(text.trim())))}
        />
      </Details>
    </>
  );
}

function Feedback({ completion: { answer, feedback } }: { completion: Completion }) {
  const parts = [
    ['You said', answer],
    ['What went well', feedback.praise],
    ['Try this next time', feedback.advice],
    ['A better version of your answer', feedback.better_answer],
  ];
  return (
    <>
      {parts.map(([name, text]) => (
        <View key={name}>
          <Label>{name}</Label>
          <Body>{text}</Body>
        </View>
      ))}
      {feedback.corrections.map((correction) => (
        <CorrectionCard key={correction.id} correction={correction} />
      ))}
    </>
  );
}
