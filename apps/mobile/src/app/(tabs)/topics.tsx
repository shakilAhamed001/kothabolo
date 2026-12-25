import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Dices } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Button } from '@/components/button';
import { Choice } from '@/components/choice';
import { Field } from '@/components/field';
import { Screen } from '@/components/screen';
import { TopicCard } from '@/components/topic-card';
import { Label, Title } from '@/components/typography';
import { colors, shadow } from '@/constants/theme';
import {
  categories,
  levels,
  MAX_TOPIC_LENGTH,
  minutes,
  modes,
  randomTopic,
  readChoices,
  topics,
  type Choices,
} from '@/lib/practice';

export default function TopicsScreen() {
  const params = useLocalSearchParams();
  const linked = readChoices(params).topic;
  const [choices, setChoices] = useState(() => readChoices(params));
  const [lastLinked, setLastLinked] = useState(linked);
  const [category, setCategory] = useState('all');
  const scroll = useRef<ScrollViewInstance>(null);

  // This tab stays open in the background, so take the new topic when Home sends one.
  if (linked !== lastLinked) {
    setLastLinked(linked);
    if (linked) setChoices((current) => ({ ...current, topic: linked }));
  }

  const update = (changes: Partial<Choices>) => setChoices((current) => ({ ...current, ...changes }));
  const topic = choices.topic.trim();

  function pick(title: string) {
    update({ topic: title });
    scroll.current?.scrollTo({ y: 0, animated: true });
  }

  return (
    <Screen scrollRef={scroll}>
      <Title>Talk about anything</Title>
      <View style={styles.form}>
        <Field
          label="Your topic"
          placeholder="Type anything"
          maxLength={MAX_TOPIC_LENGTH}
          value={choices.topic}
          onChangeText={(text) => update({ topic: text })}
        />
        <Button
          look="soft"
          icon={Dices}
          label="Surprise me"
          onPress={() => update({ topic: randomTopic(choices.topic) })}
        />
        <Choice
          legend="Your level"
          options={levels.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.level}
          onChange={(level) => update({ level })}
        />
        <Choice
          row
          legend="Minutes"
          options={minutes.map((value) => ({ value, label: String(value) }))}
          value={choices.minutes}
          onChange={(value) => update({ minutes: value })}
        />
        <Choice
          row
          legend="How do you want to talk?"
          options={modes.map(({ id, name, about }) => ({ value: id, label: name, about }))}
          value={choices.mode}
          onChange={(mode) => update({ mode })}
        />
        <Button
          icon={ArrowRight}
          label={topic ? 'Start conversation' : 'Choose a topic to start'}
          disabled={!topic}
          onPress={() => router.push({ pathname: '/tutor', params: { ...choices, topic } })}
        />
      </View>

      <View style={styles.filters}>
        {[{ id: 'all', name: 'All' }, ...categories].map(({ id, name }) => {
          const selected = category === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setCategory(id)}
              style={[styles.filter, selected && styles.filterSelected]}>
              <Label style={selected && styles.filterTextSelected}>{name}</Label>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.cards}>
        {topics
          .filter((item) => category === 'all' || item.category === category)
          .map(({ title, question }) => (
            <TopicCard
              key={title}
              title={title}
              question={question}
              selected={choices.topic === title}
              onPress={() => pick(title)}
            />
          ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 18, padding: 20, borderRadius: 28, backgroundColor: colors.card, ...shadow },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filter: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 23,
    backgroundColor: colors.card,
  },
  filterSelected: { borderColor: colors.ink, backgroundColor: colors.ink },
  filterTextSelected: { color: '#FFFFFF' },
  cards: { gap: 12 },
});
