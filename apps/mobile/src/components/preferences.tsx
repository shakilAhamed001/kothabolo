import { corrections, languages, levels, type Preferences } from '@/lib/practice';
import { Choice } from './choice';

type Named<T> = { id: T; name: string; about?: string };
export const options = <T,>(list: Named<T>[]) =>
  list.map(({ id, name, about }) => ({ value: id, label: name, about }));

const goals = [5, 10, 20, 30].map((value) => ({ value, label: `${value} min` }));

type Main = Pick<Preferences, 'level' | 'correction' | 'explanation_language' | 'daily_goal_minutes'>;
type Props = { value: Main; onChange: (changes: Partial<Main>) => void };

/** The choices that a new student makes first, and can change later in Settings. */
export function MainPreferences({ value, onChange }: Props) {
  return (
    <>
      <Choice
        legend="Your level"
        options={options(levels)}
        value={value.level}
        onChange={(level) => onChange({ level })}
      />
      <Choice
        legend="Corrections"
        options={options(corrections)}
        value={value.correction}
        onChange={(correction) => onChange({ correction })}
      />
      <Choice
        row
        legend="Explain my mistakes in"
        options={options(languages)}
        value={value.explanation_language}
        onChange={(explanation_language) => onChange({ explanation_language })}
      />
      <Choice
        row
        legend="Speaking goal for each day"
        options={goals}
        value={value.daily_goal_minutes}
        onChange={(daily_goal_minutes) => onChange({ daily_goal_minutes })}
      />
    </>
  );
}
