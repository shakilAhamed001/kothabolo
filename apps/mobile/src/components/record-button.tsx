import { Mic, Square } from 'lucide-react-native';
import { useEffect } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import type { Recording } from '@/lib/client';
import { clock } from '@/lib/practice';
import { LONGEST_RECORDING, useRecorder } from '@/lib/use-recorder';
import { Button } from './button';
import { Problem } from './state';
import { Label } from './typography';

type Props = { label?: string; disabled?: boolean; onRecording: (recording: Recording) => void };

/** Press to speak, press again to send. */
export function RecordButton({ label = 'Speak', disabled, onRecording }: Props) {
  const { state, seconds, start, finish, cancel } = useRecorder();

  const send = async () => {
    const recording = await finish();
    if (recording) onRecording(recording);
  };

  const tooLong = state === 'on' && seconds >= LONGEST_RECORDING;
  useEffect(() => {
    if (tooLong) void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the time runs out
  }, [tooLong]);

  if (state === 'on') {
    return (
      <View style={styles.recording}>
        <Label style={styles.time}>Listening… {clock(seconds)}</Label>
        <Button icon={Square} label="Done" onPress={send} />
        <Button look="soft" label="Cancel" onPress={cancel} />
      </View>
    );
  }
  return (
    <View style={styles.recording}>
      {state === 'blocked' && (
        <>
          <Problem>The microphone is not allowed. Open the settings, choose Permissions, then allow Microphone.</Problem>
          <Button look="soft" label="Open settings" onPress={() => void Linking.openSettings()} />
        </>
      )}
      {state === 'failed' && (
        <Problem>The microphone could not start. Close other apps that use it, then try again.</Problem>
      )}
      <Button icon={Mic} label={label} disabled={disabled || state === 'asking'} onPress={start} />
    </View>
  );
}

const styles = StyleSheet.create({
  recording: { gap: 10 },
  time: { textAlign: 'center' },
});
