import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Body, Heading, Label, Title } from '@/components/typography';
import { colors } from '@/constants/theme';

const coming = [
  ['Daily conversation', 'Short talks about ordinary life'],
  ['Interview practice', 'Answer real interview questions'],
  ['Business English', 'Meetings, calls and presentations'],
  ['Daily challenge', 'One speaking task a day'],
  ['Grammar', 'Check a sentence and learn the rule'],
  ['Vocabulary', 'Save words and review them'],
  ['Pronunciation', 'Listen, repeat and compare'],
];

export default function PracticeScreen() {
  return (
    <Screen>
      <Title>Practice</Title>
      <View style={styles.hero}>
        <Heading style={styles.heroTitle}>Talk about anything</Heading>
        <Body style={styles.heroText}>Choose a topic, your level and how long you want to talk.</Body>
        <Button label="Choose a topic" onPress={() => router.navigate('/topics')} />
      </View>
      <Heading>Coming later</Heading>
      <View>
        {coming.map(([name, about]) => (
          <View key={name} style={styles.item}>
            <Label>{name}</Label>
            <Body>{about}</Body>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 8, padding: 24, borderRadius: 28, backgroundColor: colors.ink },
  heroTitle: { color: '#FFFFFF' },
  heroText: { marginBottom: 10, color: colors.onInk },
  item: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
});
