"use client";

import { useState } from "react";
import type { QuizQuestion, SavedWord } from "@/lib/client";
import { count } from "@/lib/practice";
import { api } from "@/lib/session";
import { useAction, useLoad } from "@/lib/use-load";
import { Button } from "./ui/button";
import { Card, Title } from "./ui/section";
import { Loaded, Loading, Problem } from "./ui/state";
import { ListenButton, WordCard } from "./word-card";

export function VocabularyPage() {
  const daily = useLoad(api.dailyWords);
  const saved = useLoad(api.savedWords);
  const [activity, setActivity] = useState<"cards" | "quiz" | null>(null);
  const finish = () => {
    setActivity(null);
    saved.reload();
  };

  if (activity === "quiz") return <Quiz onFinish={finish} />;
  if (activity === "cards" && saved.data) return <Flashcards words={saved.data} onFinish={finish} />;

  return (
    <>
      <Title about="Words for your level, and the words you met in your conversations.">Vocabulary</Title>
      <section>
        <h2 className="mb-3 text-2xl">Today’s words</h2>
        <Loaded result={daily}>
          {(words) =>
            words.length === 0 ? (
              <p className="text-muted">You have already saved every word for your level.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {words.map((word) => (
                  <li key={word.id}>
                    <WordCard word={word} onChange={saved.reload} />
                  </li>
                ))}
              </ul>
            )
          }
        </Loaded>
      </section>
      <section className="mt-12">
        <h2 className="mb-3 text-2xl">Your word list</h2>
        <Loaded result={saved}>
          {(words) =>
            words.length === 0 ? (
              <p className="text-muted">Save a word and it appears here, ready to review.</p>
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  <Button onClick={() => setActivity("cards")}>Review with flashcards</Button>
                  <Button look="soft" onClick={() => setActivity("quiz")}>
                    Take a quiz
                  </Button>
                  <span className="px-2 text-muted">{count(words.length, "word")}</span>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {words.map((word) => (
                    <li key={word.id}>
                      <WordCard word={word} />
                    </li>
                  ))}
                </ul>
              </>
            )
          }
        </Loaded>
      </section>
    </>
  );
}

/** Words that are due come first. Every answer decides when the word returns. */
function Flashcards({ words, onFinish }: { words: SavedWord[]; onFinish: () => void }) {
  const [round] = useState(() => {
    const today = new Date().toLocaleDateString("en-CA"); // 2026-12-25
    const due = words.filter(({ due_on }) => due_on <= today);
    return (due.length ? due : words).slice(0, 20);
  });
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

  if (!word) {
    return <Finished onFinish={onFinish}>{`You knew ${known} of ${round.length}.`}</Finished>;
  }
  return (
    <div className="mx-auto max-w-lg">
      <Title about={`Card ${index + 1} of ${round.length}`}>Flashcards</Title>
      <Card className="flex min-h-72 flex-col items-center justify-center text-center">
        <p className="text-4xl font-bold break-words">{word.word}</p>
        <p className="my-2 text-muted">{word.phonetic}</p>
        <ListenButton text={word.word} />
        {open && (
          <div className="mt-5">
            <p className="text-lg">{word.meaning}</p>
            <p lang="bn">{word.bangla}</p>
            <p className="mt-2 text-muted">{word.example}</p>
          </div>
        )}
      </Card>
      {error && (
        <div className="mt-3">
          <Problem>{error}</Problem>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {open ? (
          <>
            <Button look="soft" disabled={busy} onClick={() => answer(false)}>
              Not yet
            </Button>
            <Button disabled={busy} onClick={() => answer(true)}>
              I knew it
            </Button>
          </>
        ) : (
          <Button className="col-span-2" onClick={() => setOpen(true)}>
            Show the meaning
          </Button>
        )}
      </div>
      <Button look="plain" className="mt-2 w-full" onClick={onFinish}>
        Stop
      </Button>
    </div>
  );
}

function Quiz({ onFinish }: { onFinish: () => void }) {
  const result = useLoad(api.quiz);
  return (
    <div className="mx-auto max-w-lg">
      <Loaded result={result}>
        {(questions) =>
          questions.length ? (
            <Questions questions={questions} onFinish={onFinish} />
          ) : (
            <Finished onFinish={onFinish}>Save a few words first.</Finished>
          )
        }
      </Loaded>
    </div>
  );
}

function Questions({ questions, onFinish }: { questions: QuizQuestion[]; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const { busy, error, run } = useAction();
  const question = questions[index];

  if (!question) {
    return <Finished onFinish={onFinish}>{`${right} of ${questions.length} correct.`}</Finished>;
  }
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
      <Title about={`Question ${index + 1} of ${questions.length}`}>Quiz</Title>
      <Card>
        <p>What does this mean?</p>
        <p className="mt-1 text-3xl font-bold break-words">{question.word.word}</p>
        <div className="mt-5 grid gap-2">
          {question.options.map((option) => {
            const mark =
              picked === null
                ? ""
                : option === question.answer
                  ? "border-success!"
                  : option === picked
                    ? "border-danger!"
                    : "";
            return (
              <button
                key={option}
                type="button"
                disabled={picked !== null}
                onClick={() => setPicked(option)}
                className={`min-h-12 rounded-2xl border-2 border-line px-4 py-2 text-left font-semibold hover:border-primary ${mark}`}
              >
                {option}
              </button>
            );
          })}
        </div>
        <div aria-live="polite">
          {picked !== null && (
            <p className="mt-4 text-lg font-semibold">
              {correct ? "Correct." : `The answer is “${question.answer}”.`}{" "}
              <span className="font-normal text-muted">{question.word.example}</span>
            </p>
          )}
        </div>
      </Card>
      {error && (
        <div className="mt-3">
          <Problem>{error}</Problem>
        </div>
      )}
      {busy ? (
        <Loading>Saving…</Loading>
      ) : (
        <Button className="mt-4 w-full" disabled={picked === null} onClick={next}>
          Next
        </Button>
      )}
    </>
  );
}

function Finished({ children, onFinish }: { children: React.ReactNode; onFinish: () => void }) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <h1 className="text-3xl">{children}</h1>
      <p className="mt-2 mb-5 text-muted">Words you did not know come back sooner.</p>
      <Button onClick={onFinish}>Back to your words</Button>
    </Card>
  );
}
