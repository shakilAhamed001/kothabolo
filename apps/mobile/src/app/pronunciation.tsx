import { Volume2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { RecordButton } from '@/components/record-button';
import { Screen } from '@/components/screen';
import { Loading, Problem } from '@/components/state';
import { TopicCard } from '@/components/topic-card';
import { Body, Heading, Label, Title } from '@/components/typography';
import { card, colors } from '@/constants/theme';
import type { PronunciationResult } from '@/lib/client';
import { another, sentences } from '@/lib/practice';
import { api, useMe } from '@/lib/session';
import { useSpeech } from '@/lib/speech';
import { useAction, useLoad } from '@/lib/use-load';

const looks: Record<string, TextStyle> = {
  understood: { color: colors.success },
  unclear: { color: colors.warning, textDecorationLine: 'underline' },
  different: { color: colors.danger, textDecorationLine: 'underline' },
  missing: { color: colors.danger, textDecorationLine: 'line-through' },
};

export default function PronunciationScreen() {
  const [{ preferences }] = useMe();
  const { say } = useSpeech();
  const list = sentences[preferences.level];
  const [target, setTarget] = useState(list[0]);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const { busy, error, run } = useAction();
  const history = useLoad(api.pronunciationAttempts);

  const change = (text: string) => {
    setTarget(text);
    setResult(null);
  };

  return (
    <Screen edges={['bottom']}>
      <Title>Pronunciation</Title>
      <Body>Listen, say the same sentence, and see which words were understood.</Body>
      <View style={card}>
        <Field label="Sentence to practise" multiline maxLength={200} value={target} onChangeText={change} />
        <Button look="soft" icon={Volume2} label="Listen" onPress={() => say(target)} />
        <Button look="soft" label="Another one" onPress={() => change(another(list, target))} />
        {busy ? (
          <Loading>Listening to your recording…</Loading>
        ) : (
          <RecordButton
            label="Say it"
            disabled={!/[a-z]/i.test(target)}
            onRecording={(recording) =>
              run(async () => {
                setResult(await api.pronounce(target.trim(), recording));
                history.reload();
              })
            }
          />
        )}
        {error !== '' && <Problem>{error}</Problem>}
        {result && !busy && <Result result={result} />}
      </View>
      <Heading>Your last attempts</Heading>
      {history.error !== '' && <Problem retry={history.reload}>{history.error}</Problem>}
      {history.data?.length === 0 && <Body>Your attempts will appear here.</Body>}
      {history.data?.slice(0, 10).map((attempt) => (
        <TopicCard
          key={attempt.id}
          title={attempt.target}
          question={`${attempt.understood_percent}% understood`}
          onPress={() => change(attempt.target)}
        />
      ))}
    </Screen>
  );
}

function Result({ result: { words, heard, understood_percent } }: { result: PronunciationResult }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.result}>
      <Heading>
        {words.map(({ word, result }, index) => (
          <Text key={index} style={looks[result]}>
            {word}{' '}
          </Text>
        ))}
      </Heading>
      <Label>{understood_percent}% of the words were understood</Label>
      {words
        .filter(({ result }) => result !== 'understood')
        .map(({ word, result, heard: instead }, index) => (
          <Body key={index} style={{ color: colors.ink }}>
            {word}:{' '}
            {result === 'missing'
              ? 'I did not hear this word.'
              : result === 'different'
                ? instead
                  ? `I heard “${instead}”.`
                  : 'I heard something else here.'
                : 'I was not sure about this word. Say it slowly and clearly.'}
          </Body>
        ))}
      <Body>I heard: “{heard}”</Body>
      <Body style={styles.small}>
        This is an estimate from speech recognition, not an official score. Noise and your microphone can
        change it.
      </Body>
    </View>
  );
}

const styles = StyleSheet.create({
  result: { gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  small: { fontSize: 15, lineHeight: 21 },
});
