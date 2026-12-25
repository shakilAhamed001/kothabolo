import { BookOpen, Coffee, Cpu, Globe, Music, Trophy } from "lucide-react";
import Link from "next/link";
import { choicesUrl, defaultChoices, type topics } from "@/lib/practice";

const icons: Record<string, typeof Coffee> = {
  daily: Coffee,
  tech: Cpu,
  sports: Trophy,
  learning: BookOpen,
  world: Globe,
  fun: Music,
};

export function TopicCards(props: { topics: typeof topics }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {props.topics.map(({ title, question, category }) => {
        const Icon = icons[category];
        return (
          <li key={title}>
            <Link
              href={choicesUrl("/topics", { ...defaultChoices, topic: title })}
              className="flex h-full gap-4 rounded-3xl bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5 motion-reduce:transform-none"
            >
              <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-secondary" />
              <span>
                <span className="block text-lg leading-snug font-bold">{title}</span>
                <span className="text-muted">{question}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
