import Form from "next/form";
import { ArrowRight } from "lucide-react";
import { Fix } from "@/components/fix";
import { LevelExamples } from "@/components/level-examples";
import { TutorAvatar } from "@/components/tutor-avatar";
import { Button } from "@/components/ui/button";
import { inputStyle } from "@/components/ui/field";
import { available } from "@/lib/availability";
import { MAX_TOPIC_LENGTH } from "@/lib/practice";

const tutors = [
  { name: "Friendly teacher", line: "Take your time. What would you like to tell me first?" },
  { name: "Professional coach", line: "Good point. Now say it as you would in a meeting." },
  { name: "Casual partner", line: "No way, you've never tried it? Why not?" },
  { name: "Interviewer", line: "Tell me about a problem you solved, step by step." },
  { name: "Debate partner", line: "I disagree. Convince me with one real example." },
];

function Student({ children }: { children: React.ReactNode }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-primary-soft px-5 py-3">{children}</p>
  );
}

function Tutor({ children }: { children: React.ReactNode }) {
  return <p className="w-fit max-w-[85%] rounded-3xl rounded-bl-md bg-page px-5 py-3">{children}</p>;
}

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="grid gap-12 pt-8 pb-20 md:pt-14 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
        <div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl">
            Talk about anything. <span className="text-primary">In English.</span>
          </h1>
          <p className="mt-5 max-w-lg text-xl text-muted">
            KothaBolo is an AI tutor that asks real questions, listens to your answers and fixes the
            mistakes that matter.
          </p>
          <Form action="/topics" className="mt-8 max-w-lg">
            <label htmlFor="home-topic" className="mb-2 block font-semibold">
              What do you want to talk about?
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="home-topic"
                name="topic"
                required
                maxLength={MAX_TOPIC_LENGTH}
                placeholder="Cricket, my job, life on Mars"
                autoComplete="off"
                className={inputStyle}
              />
              <Button type="submit" className="shrink-0">
                Continue <ArrowRight aria-hidden className="size-5" />
              </Button>
            </div>
          </Form>
          {!available.tutor && (
            <p className="mt-3 max-w-lg text-muted">
              KothaBolo is still being built. You can look around now, but conversations with the tutor
              are not open yet.
            </p>
          )}
        </div>

        <figure className="rounded-[2rem] bg-card p-5 shadow-soft sm:p-7">
          <div className="space-y-3">
            <Tutor>How do you use AI in your daily life?</Tutor>
            <Student>I use AI for learning English. It help me practice anytime.</Student>
            <Tutor>
              Nice! One small fix: it <Fix wrong="help" right="helps" /> me practice anytime. Could an
              AI ever replace your favourite teacher?
            </Tutor>
          </div>
          <figcaption className="mt-5 flex items-center gap-3 text-muted">
            <TutorAvatar className="w-9" /> Example conversation
          </figcaption>
        </figure>
      </section>

      <section className="border-t border-line py-16 sm:py-20">
        <h2 className="mb-8 text-3xl sm:text-4xl">The same topic, at your level</h2>
        <LevelExamples />
      </section>

      <section className="grid gap-8 rounded-[2rem] bg-ink p-7 text-white sm:p-12 md:grid-cols-2 md:items-center">
        <div>
          <h2 className="text-3xl sm:text-4xl">Stuck on a word? Say it in Bangla.</h2>
          <p className="mt-4 text-lg text-blue-100">
            The tutor gives you the English, explains it briefly if you need it, and keeps the
            conversation going.
          </p>
        </div>
        <div className="space-y-3 text-ink">
          <Student>
            Today is not good. <span lang="bn">আমার মন খারাপ।</span>
          </Student>
          <Tutor>
            You can say <strong>“I feel down.”</strong> I’m sorry to hear that. What happened?
          </Tutor>
        </div>
      </section>

      <section className="pt-16 sm:pt-20">
        <h2 className="text-3xl sm:text-4xl">Choose who you talk to</h2>
        <dl className="mt-6 divide-y divide-line">
          {tutors.map(({ name, line }) => (
            <div key={name} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="text-lg font-bold">{name}</dt>
              <dd className="text-lg text-muted">“{line}”</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
