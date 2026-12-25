import { Button } from '@/components/button';
import { Choice } from '@/components/choice';
import { MainPreferences, options } from '@/components/preferences';
import { Screen } from '@/components/screen';
import { Problem } from '@/components/state';
import { Body, Title } from '@/components/typography';
import { accents, minutes, modes, personalities, type Preferences } from '@/lib/practice';
import { api, useMe } from '@/lib/session';
import { useSpeech } from '@/lib/speech';
import { useAction } from '@/lib/use-load';

const speeds = [
  { value: 0.8, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 1.2, label: 'Fast' },
];

/** Every change is saved at once. */
export default function SettingsScreen() {
  const [{ preferences: now }, setMe] = useMe();
  const { say } = useSpeech();
  const { error, run } = useAction();
  const change = (changes: Partial<Preferences>) =>
    run(async () => setMe(await api.changePreferences(changes)));

  return (
    <Screen edges={['bottom']}>
      <Title>Settings</Title>
      <Body>Changes are saved at once, and count on the website too.</Body>
      {error !== '' && <Problem>{error}</Problem>}
      <MainPreferences value={now} onChange={change} />
      <Choice
        legend="Your tutor"
        options={options(personalities)}
        value={now.personality}
        onChange={(personality) => change({ personality })}
      />
      <Choice
        row
        legend="Accent"
        options={options(accents)}
        value={now.accent}
        onChange={(accent) => change({ accent })}
      />
      <Choice
        row
        legend="Speaking speed"
        options={speeds}
        value={now.speed}
        onChange={(speed) => change({ speed })}
      />
      <Button look="soft" label="Listen to this speed and accent" onPress={() => say('Hello! This is how I will speak.')} />
      <Body>The app speaks with your phone’s own voice. If an accent is missing, add it in your phone’s text-to-speech settings.</Body>
      <Choice
        row
        legend="Usual way to talk"
        options={options(modes)}
        value={now.mode}
        onChange={(mode) => change({ mode })}
      />
      <Choice
        row
        legend="Usual length in minutes"
        options={minutes.map((value) => ({ value, label: String(value) }))}
        value={now.minutes}
        onChange={(value) => change({ minutes: value })}
      />
    </Screen>
  );
}
