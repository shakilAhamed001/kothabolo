import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Loaded, Loading, Problem } from '@/components/state';
import { Body, Heading, Label, Title } from '@/components/typography';
import { ListenButton, WordCard } from '@/components/word-card';
import { card, colors } from '@/constants/theme';
import type { QuizQuestion, SavedWord } from '@/lib/client';
import { count, toReview } from '@/lib/practice';
import { api } from '@/lib/session';
import { useAction, useLoad } from '@/lib/use-load';

export default function VocabularyScreen() {
  const daily = useLoad(api.dailyWords);
  const saved = useLoad(api.savedWords);
  const [activity, setActivity] = useState<'cards' | 'quiz' | null>(null);
  const finish = () => {
    setActivity(null);
    saved.reload();
  };

  if (activity !== null) {
    return (
      <Screen edges={['bottom']}>
        {activity === 'quiz' ? <Quiz onFinish={finish} /> : <Flashcards words={saved.data!} onFinish={finish} />}
      </Screen>
    );
  }
  return (
    <Screen edges={['bottom']}>
      <Title>Vocabulary</Title>
      <Heading>Today’s words</Heading>
      <Loaded result={daily}>
        {(words) => words.map((word) => <WordCard key={word.id} word={word} onChange={saved.reload} />)}
      </Loaded>
      <Heading>Your word list</Heading>
      <Loaded result={saved}>
        {(words) =>
          words.length === 0 ? (
            <Body>Save a word and it appears here, ready to review.</Body>
          ) : (
            <>
              <Button label="Review with flashcards" onPress={() => setActivity('cards')} />
              <Button look="soft" label="Take a quiz" onPress={() => setActivity('quiz')} />
              <Body>{count(words.length, 'word')}</Body>
              {words.map((word) => (
                <WordCard key={word.id} word={word} />
              ))}
            </>
          )
        }
      </Loaded>
    </Screen>
  );
}

/** Words that are due come first. Every answer decides when the word returns. */
function Flashcards({ words, onFinish }: { words: SavedWord[]; onFinish: () => void }) {
  const [round] = useState(() => toReview(words));
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [known, setKnown] = useState(0);
  const { busy, error, run } = useAction();
  const word = round[index];

  const answer = (correct: boolean) =>
    run(async () => {
      await api.reviewWord(word.id, correct);
      setKnown((number) => number + Number(correct));
      setIndex(index + 1);
      setOpen(false);
    });

  if (!word) return <Finished onFinish={onFinish}>{`You knew ${known} of ${round.length}.`}</Finished>;
  return (
    <>
      <Title>Flashcards</Title>
      <Body>
        Card {index + 1} of {round.length}
      </Body>
      <View style={[card, styles.flashcard]}>
        <Title style={styles.center}>{word.word}</Title>
        <Body>{word.phonetic}</Body>
        <ListenButton text={word.word} />
        {open && (
          <>
            <Body style={[styles.center, styles.ink]}>{word.meaning}</Body>
            <Body style={[styles.center, styles.ink]}>{word.bangla}</Body>
            <Body style={styles.center}>{word.example}</Body>
          </>
        )}
      </View>
      {error !== '' && <Problem>{error}</Problem>}
      {open ? (
        <>
          <Button label="I knew it" disabled={busy} onPress={() => answer(true)} />
          <Button look="soft" label="Not yet" disabled={busy} onPress={() => answer(false)} />
        </>
      ) : (
        <Button label="Show the meaning" onPress={() => setOpen(true)} />
      )}
      <Button look="soft" label="Stop" onPress={onFinish} />
    </>
  );
}

function Quiz({ onFinish }: { onFinish: () => void }) {
  const result = useLoad(api.quiz);
  return (
    <Loaded result={result}>
      {(questions) =>
        questions.length ? (
          // Coming back to this screen loads new questions. The key starts the quiz again with them.
          <Questions key={questions.map(({ word }) => word.id).join()} questions={questions} onFinish={onFinish} />
        ) : (
          <Finished onFinish={onFinish}>Save a few words first.</Finished>
        )
      }
    </Loaded>
  );
}

function Questions({ questions, onFinish }: { questions: QuizQuestion[]; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const { busy, error, run } = useAction();
  const question = questions[index];

  if (!question) return <Finished onFinish={onFinish}>{`${right} of ${questions.length} correct.`}</Finished>;
  const correct = picked === question.answer;
  const next = () =>
    run(async () => {
      await api.reviewWord(question.word.id, correct);
      setRight((number) => number + Number(correct));
      setPicked(null);
      setIndex(index + 1);
    });

  return (
    <>
      <Title>Quiz</Title>
      <Body>
        Question {index + 1} of {questions.length}
      </Body>
      <View style={card}>
        <Body>What does this mean?</Body>
        <Heading>{question.word.word}</Heading>
        {question.options.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            disabled={picked !== null}
            onPress={() => setPicked(option)}
            style={[
              styles.option,
              picked !== null && option === question.answer && { borderColor: colors.success },
              picked === option && !correct && { borderColor: colors.danger },
            ]}>
            <Label>{option}</Label>
          </Pressable>
        ))}
        {picked !== null && (
          <Label accessibilityLiveRegion="polite">
            {correct ? 'Correct.' : `The answer is “${question.answer}”.`}
          </Label>
        )}
      </View>
      {error !== '' && <Problem>{error}</Problem>}
      {busy ? <Loading>Saving…</Loading> : <Button label="Next" disabled={picked === null} onPress={next} />}
    </>
  );
}

function Finished({ children, onFinish }: { children: string; onFinish: () => void }) {
  return (
    <>
      <Title>{children}</Title>
      <Body>Words you did not know come back sooner.</Body>
      <Button label="Back to your words" onPress={onFinish} />
    </>
  );
}

const styles = StyleSheet.create({
  flashcard: { minHeight: 280, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  ink: { color: colors.ink },
  option: {
    minHeight: 50,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: 16,
  },
});
