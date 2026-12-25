import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { TutorAvatar } from '@/components/tutor-avatar';
import { Body, Heading, Title } from '@/components/typography';
import { colors, shadow } from '@/constants/theme';
import { levels, readChoices } from '@/lib/practice';

export default function TutorScreen() {
  const choices = readChoices(useLocalSearchParams());
  const level = levels.find(({ id }) => id === choices.level)!;
  return (
    <Screen edges={['bottom']}>
      <View>
        <Title>{choices.topic || 'Your conversation'}</Title>
        <Body>
          {level.name}, {choices.minutes} minutes, {choices.mode}
        </Body>
      </View>
      <View style={styles.stage}>
        <TutorAvatar size={180} />
      </View>
      <View style={styles.conversation}>
        <Heading>Conversation</Heading>
        <Notice>
          The tutor is not connected yet, so this conversation cannot start. When it opens, everything
          you both say will appear here, with corrections.
        </Notice>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', padding: 36, borderRadius: 28, backgroundColor: colors.primarySoft },
  conversation: { gap: 14, padding: 20, borderRadius: 28, backgroundColor: colors.card, ...shadow },
});
