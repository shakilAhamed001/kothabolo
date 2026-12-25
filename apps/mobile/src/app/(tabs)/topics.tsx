import { useLocalSearchParams } from 'expo-router';

import { Picker } from '@/components/picker';
import { MAX_TOPIC_LENGTH, topics } from '@/lib/practice';

export default function TopicsScreen() {
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  return (
    <Picker
      title="Talk about anything"
      kind="topic"
      ask="Your topic"
      placeholder="Type anything"
      linked={topic?.slice(0, MAX_TOPIC_LENGTH)}
      ideas={topics}
    />
  );
}
