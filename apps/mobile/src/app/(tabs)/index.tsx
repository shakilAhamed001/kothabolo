import { router } from 'expo-router';
import { MessagesSquare } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { TopicCard } from '@/components/topic-card';
import { TutorAvatar } from '@/components/tutor-avatar';
import { Body, Heading, Title } from '@/components/typography';
import { colors } from '@/constants/theme';
import { categories, topics } from '@/lib/practice';

// One idea from each category, so the first screen always shows some variety.
const ideas = categories.map(({ id }) => topics.find(({ category }) => category === id)!);

export default function HomeScreen() {
  return (
    <Screen>
      <View style={styles.hero}>
        <TutorAvatar size={96} />
        <Title style={styles.heroTitle}>What shall we talk about?</Title>
        <Body style={styles.heroText}>Any topic is fine, even a strange one.</Body>
        <Button icon={MessagesSquare} label="Choose a topic" onPress={() => router.navigate('/topics')} />
      </View>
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

const styles = StyleSheet.create({
  hero: { gap: 12, padding: 24, borderRadius: 28, backgroundColor: colors.ink },
  heroTitle: { color: '#FFFFFF' },
  heroText: { marginBottom: 6, color: colors.onInk },
  ideas: { gap: 12 },
});
