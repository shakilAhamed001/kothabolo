import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BarChart } from '@/components/bar-chart';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Loaded } from '@/components/state';
import { TutorAvatar } from '@/components/tutor-avatar';
import { Body, Heading, Title } from '@/components/typography';
import { card } from '@/constants/theme';
import type { Pattern, Progress } from '@/lib/client';
import { count, hasPractised, inMinutes, minutesByDay, mistakes, mistakesByWeek } from '@/lib/practice';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

const loadProgress = async () => {
  const [progress, patterns] = await Promise.all([api.progress(), api.patterns()]);
  return { progress, patterns };
};

export default function ProgressScreen() {
  const result = useLoad(loadProgress);
  return (
    <Screen>
      <Loaded result={result}>
        {({ progress, patterns }) =>
          hasPractised(progress) ? <Numbers progress={progress} patterns={patterns} /> : <Empty />
        }
      </Loaded>
    </Screen>
  );
}

function Numbers({ progress, patterns }: { progress: Progress; patterns: Pattern[] }) {
  const weeks = mistakesByWeek(progress.days);
  const numbers = [
    ['Days in a row', progress.current_streak],
    ['Best streak', count(progress.longest_streak, 'day')],
    ['Time spoken', inMinutes(progress.total_voice_seconds)],
    ['Conversations', progress.total_conversations],
    ['Words saved', progress.saved_words],
    ['Words learned', progress.learned_words],
  ];
  return (
    <>
      <Title>Progress</Title>
      <Body>Every number comes from your own practice.</Body>
      <View style={styles.grid}>
        {numbers.map(([name, value]) => (
          <View key={name} style={[card, styles.number]}>
            <Body>{name}</Body>
            <Heading>{value}</Heading>
          </View>
        ))}
      </View>
      <View style={card}>
        <BarChart
          title="Minutes spoken, last 14 days"
          unit="min"
          bars={minutesByDay(progress.days)}
          goal={progress.daily_goal_minutes}
        />
      </View>
      {weeks.length > 1 && (
        <View style={card}>
          <BarChart title="Mistakes in every 10 answers, by week" unit="mistakes" bars={weeks} />
        </View>
      )}
      {patterns.length > 0 && (
        <View style={card}>
          <Heading>What you get wrong most</Heading>
          {patterns.map((pattern) => (
            <Body key={pattern.category}>
              {mistakes[pattern.category]}: {count(pattern.count, 'time')}
            </Body>
          ))}
          <Button look="soft" label="See the rules" onPress={() => router.push('/grammar')} />
        </View>
      )}
      <Button look="soft" label="Read your conversation reports" onPress={() => router.push('/history')} />
    </>
  );
}

function Empty() {
  return (
    <View style={styles.empty}>
      <TutorAvatar size={120} />
      <Title style={styles.center}>Nothing to show yet</Title>
      <Body style={styles.center}>
        After your first conversation, this page shows your speaking time, your streak and the mistakes you
        are fixing.
      </Body>
      <Button label="Choose a topic" onPress={() => router.navigate('/topics')} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  number: { flexGrow: 1, flexBasis: '44%', gap: 2, padding: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  center: { textAlign: 'center' },
});
