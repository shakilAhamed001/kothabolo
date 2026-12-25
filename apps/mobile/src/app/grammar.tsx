import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { CorrectionCard } from '@/components/correction-card';
import { Field } from '@/components/field';
import { Screen } from '@/components/screen';
import { Loaded, Problem } from '@/components/state';
import { Body, Heading, Label, Title } from '@/components/typography';
import { card, colors } from '@/constants/theme';
import type { GrammarResult } from '@/lib/client';
import { count, mistakes } from '@/lib/practice';
import { api } from '@/lib/session';
import { useAction, useLoad } from '@/lib/use-load';

export default function GrammarScreen() {
  const [text, setText] = useState('');
  const [result, setResult] = useState<GrammarResult | null>(null);
  const { busy, error, run } = useAction();
  const patterns = useLoad(api.patterns);

  const check = () =>
    run(async () => {
      setResult(await api.checkGrammar(text.trim()));
      patterns.reload();
    });

  return (
    <Screen edges={['bottom']}>
      <Title>Grammar</Title>
      <Body>Write a sentence. See what to change, and why.</Body>
      <View style={card}>
        <Field
          label="Your sentence"
          placeholder="Yesterday I go to the market."
          multiline
          maxLength={1000}
          value={text}
          onChangeText={setText}
        />
        <Button label={busy ? 'Checking…' : 'Check it'} disabled={busy || !text.trim()} onPress={check} />
        {error !== '' && <Problem>{error}</Problem>}
        {result && !busy && (
          <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
            <Label style={result.is_correct && { color: colors.success }}>
              {result.is_correct ? 'This is correct.' : result.corrected}
            </Label>
            {result.natural_version !== result.corrected && <Body>More natural: {result.natural_version}</Body>}
            {result.corrections.map((correction) => (
              <CorrectionCard key={correction.id} correction={correction} />
            ))}
          </View>
        )}
      </View>
      <Heading>Mistakes you repeat</Heading>
      <Loaded result={patterns}>
        {(list) =>
          list.length === 0 ? (
            <Body>Nothing yet. Mistakes from your conversations and from this page are counted here.</Body>
          ) : (
            list.map((pattern) => (
              <View key={pattern.category} style={{ gap: 8 }}>
                <Label>
                  {mistakes[pattern.category]}, {count(pattern.count, 'time')}
                </Label>
                <CorrectionCard correction={pattern.latest} />
              </View>
            ))
          )
        }
      </Loaded>
    </Screen>
  );
}
