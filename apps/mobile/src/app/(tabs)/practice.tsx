import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { LinkRow } from '@/components/link-row';
import { Screen } from '@/components/screen';
import { Body, Heading, Title } from '@/components/typography';
import { colors } from '@/constants/theme';
import { kinds } from '@/lib/practice';

export default function PracticeScreen() {
  return (
    <Screen>
      <Title>Practice</Title>
      <View style={styles.hero}>
        <Heading style={styles.heroTitle}>Talk about anything</Heading>
        <Body style={styles.heroText}>Choose a topic, your level and how long you want to talk.</Body>
        <Button label="Choose a topic" onPress={() => router.navigate('/topics')} />
      </View>
      <View>
        {kinds.map(({ id, name, about }) => (
          <LinkRow key={id} href={{ pathname: '/kind/[kind]', params: { kind: id } }} title={name} about={about} />
        ))}
        <LinkRow href="/challenge" title="Daily challenge" about="One speaking task a day" />
        <LinkRow href="/grammar" title="Grammar" about="Check a sentence and learn the rule" />
        <LinkRow href="/vocabulary" title="Vocabulary" about="Save words and review them" />
        <LinkRow href="/pronunciation" title="Pronunciation" about="Listen, repeat and compare" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 8, padding: 24, borderRadius: 28, backgroundColor: colors.ink },
  heroTitle: { color: '#FFFFFF' },
  heroText: { marginBottom: 10, color: colors.onInk },
});
