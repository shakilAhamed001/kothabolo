import { Bookmark, BookmarkCheck, Volume2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import type { Word } from '@/lib/client';
import { api } from '@/lib/session';
import { useSpeech } from '@/lib/speech';
import { useAction } from '@/lib/use-load';
import { Button } from './button';
import { Problem } from './state';
import { Body, Heading } from './typography';

export function ListenButton({ text }: { text: string }) {
  const { say } = useSpeech();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Listen to ${text}`}
      onPress={() => say(text)}
      style={({ pressed }) => [styles.listen, pressed && styles.pressed]}>
      <Volume2 color={colors.primary} size={22} />
    </Pressable>
  );
}

/** A word with everything about it, and a button to keep it. */
export function WordCard({ word, onChange }: { word: Word; onChange?: () => void }) {
  const [saved, setSaved] = useState(word.saved);
  const { busy, error, run } = useAction();
  const toggle = () =>
    run(async () => {
      await (saved ? api.removeWord(word.id) : api.saveWord(word.id));
      setSaved(!saved);
      onChange?.();
    });
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.fill}>
          <Heading>{word.word}</Heading>
          <Body>{word.phonetic}</Body>
        </View>
        <ListenButton text={word.word} />
      </View>
      <Body style={styles.ink}>{word.meaning}</Body>
      <Body style={styles.ink}>{word.bangla}</Body>
      <Body>{word.example}</Body>
      {word.synonyms.length > 0 && <Body>Similar: {word.synonyms.join(', ')}</Body>}
      {word.antonyms.length > 0 && <Body>Opposite: {word.antonyms.join(', ')}</Body>}
      <Button
        look="soft"
        icon={saved ? BookmarkCheck : Bookmark}
        label={saved ? 'Saved' : 'Save this word'}
        disabled={busy}
        onPress={toggle}
      />
      {error !== '' && <Problem>{error}</Problem>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6, padding: 18, borderWidth: 1, borderColor: colors.line, borderRadius: 22, backgroundColor: colors.card },
  top: { flexDirection: 'row', gap: 12 },
  fill: { flex: 1 },
  ink: { color: colors.ink },
  listen: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
  },
  pressed: { opacity: 0.6 },
});
