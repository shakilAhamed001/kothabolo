import { router } from 'expo-router';
import { ArrowRight, Dices } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { colors, shadow } from '@/constants/theme';
import {
  another, categories, levels, MAX_TOPIC_LENGTH, minutes, modes, personalities, type Kind, type Preferences,
} from '@/lib/practice';
import { api, useMe } from '@/lib/session';
import { useAction } from '@/lib/use-load';
import { Button } from './button';
import { Choice } from './choice';
import { Field } from './field';
import { Screen } from './screen';
import { Problem } from './state';
import { TopicCard } from './topic-card';
import { Body, Label, Title } from './typography';

type Idea = { title: string; question?: string; category?: string };
type Props = {
  title: string;
  about?: string;
  kind: Kind;
  ask: string;
  placeholder: string;
  /** A topic that another screen sent here. */
  linked?: string;
  personality?: Preferences['personality'];
  ideas: Idea[];
  edges?: ('top' | 'bottom')[];
};

/** Choose a topic and how to talk about it. Used for every kind of conversation. */
export function Picker(props: Props) {
  const { title, about, kind, ask, placeholder, linked = '', ideas, edges } = props;
  const [{ preferences }] = useMe();
  const [choices, setChoices] = useState({
    topic: linked,
    level: preferences.level,
    minutes: preferences.minutes,
    mode: preferences.mode,
    personality: props.personality ?? preferences.personality,
  });
  const [lastLinked, setLastLinked] = useState(linked);
  const [category, setCategory] = useState('all');
  const { busy, error, run } = useAction();
  const scroll = useRef<ScrollViewInstance>(null);

  // The Topics tab stays open in the background, so take the new topic when another screen sends one.
  if (linked !== lastLinked) {
    setLastLinked(linked);
    if (linked) setChoices((current) => ({ ...current, topic: linked }));
  }

  const update = (changes: Partial<typeof choices>) => setChoices((current) => ({ ...current, ...changes }));
  const topic = choices.topic.trim();

  function pick(idea: string) {
    update({ topic: idea });
    scroll.current?.scrollTo({ y: 0, animated: true });
  }

  const start = () =>
    run(async () => {
      const { id } = await api.startConversation({ ...choices, topic, kind });
      router.push({ pathname: '/tutor/[id]', params: { id } });
    });

  return (
    <Screen scrollRef={scroll} edges={edges}>
      <Title>{title}</Title>
      {about && <Body>{about}</Body>}
      <View style={styles.form}>
        <Field
          label={ask}
          placeholder={placeholder}
          maxLength={MAX_TOPIC_LENGTH}
          value={choices.topic}
          onChangeText={(text) => update({ topic: text })}
        />
        <Button
          look="soft"
          icon={Dices}
          label="Surprise me"
          onPress={() => update({ topic: another(ideas.map((idea) => idea.title), choices.topic) })}
        />
        <Choice
          legend="Your level"
          options={levels.map((level) => ({ value: level.id, label: level.name, about: level.about }))}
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
          options={modes.map((mode) => ({ value: mode.id, label: mode.name, about: mode.about }))}
          value={choices.mode}
          onChange={(mode) => update({ mode })}
        />
        <Choice
          legend="Your tutor"
          options={personalities.map((one) => ({ value: one.id, label: one.name, about: one.about }))}
          value={choices.personality}
          onChange={(personality) => update({ personality })}
        />
        {error !== '' && <Problem>{error}</Problem>}
        <Button
          icon={ArrowRight}
          label={busy ? 'Getting ready…' : topic ? 'Start conversation' : 'Choose a topic to start'}
          disabled={!topic || busy}
          onPress={start}
        />
      </View>

      {kind === 'topic' && (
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
      )}
      <View style={styles.cards}>
        {ideas
          .filter((idea) => category === 'all' || idea.category === category)
          .map((idea) => (
            <TopicCard
              key={idea.title}
              title={idea.title}
              question={idea.question}
              selected={choices.topic === idea.title}
              onPress={() => pick(idea.title)}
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
