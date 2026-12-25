import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { MainPreferences } from '@/components/preferences';
import { Screen } from '@/components/screen';
import { Problem } from '@/components/state';
import { Body, Title } from '@/components/typography';
import { api, useMe } from '@/lib/session';
import { useAction } from '@/lib/use-load';

/** Four quick questions for a new student. */
export default function WelcomeScreen() {
  const [{ display_name, preferences }, setMe] = useMe();
  const { level, correction, explanation_language, daily_goal_minutes } = preferences;
  const [answers, setAnswers] = useState({ level, correction, explanation_language, daily_goal_minutes });
  const { busy, error, run } = useAction();
  const save = () =>
    run(async () => {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      setMe(await api.changePreferences({ ...answers, timezone: timeZone }));
      router.replace('/');
    });
  return (
    <Screen edges={['top', 'bottom']}>
      <Title>{display_name ? `Welcome, ${display_name}` : 'Welcome'}</Title>
      <Body>Four quick choices. You can change them later in Settings.</Body>
      <MainPreferences value={answers} onChange={(changes) => setAnswers({ ...answers, ...changes })} />
      {error !== '' && <Problem>{error}</Problem>}
      <Button label={busy ? 'Saving…' : 'Start'} disabled={busy} onPress={save} />
    </Screen>
  );
}
