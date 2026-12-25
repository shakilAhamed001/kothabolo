import { router } from 'expo-router';
import { MessagesSquare } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Meter } from '@/components/meter';
import { Screen } from '@/components/screen';
import { Loaded } from '@/components/state';
import { TopicCard } from '@/components/topic-card';
import { TutorAvatar } from '@/components/tutor-avatar';
import { Body, Heading, Label, Title } from '@/components/typography';
import { card, colors } from '@/constants/theme';
import { categories, count, inMinutes, mistakes, topics } from '@/lib/practice';
import { api, useMe } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

// One idea from each category, so the first screen always shows some variety.
const ideas = categories.map(({ id }) => topics.find(({ category }) => category === id)!);

const loadHome = async () => {
  const [progress, conversations, challenge, patterns] = await Promise.all([
    api.progress(),
    api.conversations(),
    api.todaysChallenge(),
    api.patterns(),
  ]);
  return { progress, conversations, challenge, pattern: patterns.at(0) };
};
type Home = Awaited<ReturnType<typeof loadHome>>;

export default function HomeScreen() {
  const [{ display_name }] = useMe();
  const home = useLoad(loadHome);
  return (
    <Screen>
      <View style={styles.hero}>
        <TutorAvatar size={96} />
        <Title style={styles.heroTitle}>
          {display_name ? `${display_name}, what shall we talk about?` : 'What shall we talk about?'}
        </Title>
        <Body style={styles.heroText}>Any topic is fine, even a strange one.</Body>
        <Button icon={MessagesSquare} label="Choose a topic" onPress={() => router.navigate('/topics')} />
      </View>
      <Loaded result={home}>{(data) => <Today home={data} />}</Loaded>
      <Heading>Ideas to start with</Heading>
      <View style={styles.ideas}>
        {ideas.map(({ title, question }) => (
          <TopicCard
            key={title}
            title={title}
            question={question}
            onPress={() => router.navigate({ pathname: '/topics', params: { topic: title } })}
          />
        ))}
      </View>
    </Screen>
  );
}

function Today({ home: { progress, conversations, challenge, pattern } }: { home: Home }) {
  const open = conversations.find(({ status }) => status === 'active');
  const spoken = progress.days.at(-1)!.voice_seconds;
  const goal = progress.daily_goal_minutes * 60;
  return (
    <>
      {open && (
        <View style={card}>
          <Heading>Not finished yet</Heading>
          <Label>{open.topic}</Label>
          <Button
            look="soft"
            label="Continue"
            onPress={() => router.push({ pathname: '/tutor/[id]', params: { id: open.id } })}
          />
        </View>
      )}
      <View style={card}>
        <Heading>Today</Heading>
        <Label>
          {inMinutes(spoken)} spoken. {spoken >= goal ? 'You reached your goal.' : `Your goal is ${progress.daily_goal_minutes} min.`}
        </Label>
        <Meter label="Today’s speaking goal" value={spoken} max={goal} />
        <Body>
          {progress.current_streak
            ? `${count(progress.current_streak, 'day')} in a row`
            : 'Practise today to start a streak.'}
        </Body>
      </View>
      <View style={card}>
        <Heading>Daily challenge</Heading>
        <Label>{challenge.challenge.title}</Label>
        <Body>{challenge.challenge.instructions}</Body>
        <Button
          look="soft"
          label={challenge.completion ? 'Done. See your feedback' : 'Try it'}
          onPress={() => router.push('/challenge')}
        />
      </View>
      {pattern && (
        <View style={card}>
          <Heading>Work on this</Heading>
          <Label>{mistakes[pattern.category]}</Label>
          <Body>
            {count(pattern.count, 'mistake')} so far. The latest: {pattern.latest.corrected}
          </Body>
          <Button look="soft" label="See the rule" onPress={() => router.push('/grammar')} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 12, padding: 24, borderRadius: 28, backgroundColor: colors.ink },
  heroTitle: { color: '#FFFFFF' },
  heroText: { marginBottom: 6, color: colors.onInk },
  ideas: { gap: 12 },
});
