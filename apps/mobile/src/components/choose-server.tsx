import { useState } from 'react';

import { serverAddress, useSession } from '@/lib/session';
import { useAction } from '@/lib/use-load';
import { Button } from './button';
import { Field } from './field';
import { Screen } from './screen';
import { Problem } from './state';
import { TutorAvatar } from './tutor-avatar';
import { Body, Title } from './typography';

/** Asks once where KothaBolo runs: on a PC at home, or on the internet. */
export function ChooseServer() {
  const { moveTo, retry } = useSession();
  const [typed, setTyped] = useState(serverAddress());
  const { busy, error, run } = useAction();
  const connect = () => run(() => moveTo(typed));

  return (
    <Screen edges={['top', 'bottom']}>
      <TutorAvatar size={110} />
      <Title>Connect to KothaBolo</Title>
      <Body>
        On your PC, open a terminal in the kothabolo folder and type “npm run phone”. It shows the address to
        type here. The phone and the PC must use the same Wi-Fi.
      </Body>
      <Body>Is your KothaBolo online? Then type its internet address.</Body>
      <Field
        label="Server address"
        placeholder="192.168.1.5:8000"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        value={typed}
        onChangeText={setTyped}
        onSubmitEditing={connect}
      />
      {error !== '' && <Problem>{error}</Problem>}
      <Button label={busy ? 'Connecting…' : 'Connect'} disabled={busy || typed.trim() === ''} onPress={connect} />
      {serverAddress() !== '' && <Button look="soft" label="Go back" disabled={busy} onPress={retry} />}
    </Screen>
  );
}
