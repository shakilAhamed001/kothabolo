import { useFocusEffect } from 'expo-router';
import { Keyboard, Mic, MicOff, Pause, Play } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { LiveAudio } from '@/lib/live-audio';
import { LiveCall, type CallState } from '@/lib/live-call';
import { clock } from '@/lib/practice';
import { api } from '@/lib/session';
import type { useConversation } from '@/lib/use-conversation';
import { Button } from './button';
import { Problem } from './state';
import { TutorAvatar } from './tutor-avatar';
import { Body, Heading, Label } from './typography';
import { Waveform } from './waveform';

type Props = {
  id: string;
  put: ReturnType<typeof useConversation>['put'];
  /** The parent hangs up through this before it ends the conversation. */
  callRef: React.RefObject<LiveCall | null>;
  onTimeUp: () => void;
  onUseText: () => void;
};

function describe(state: CallState): string {
  switch (state.step) {
    case 'connecting':
      return 'Connecting you to your tutor…';
    case 'reconnecting':
      return 'The connection dropped. Connecting again…';
    case 'paused':
      return 'Paused. Your microphone is off.';
    case 'time_up':
      return 'Your time is up. Writing your report…';
    case 'live':
      return state.tutorSpeaking ? 'The tutor is speaking' : state.muted ? 'You are muted' : 'I’m listening';
    default:
      return 'Ready when you are';
  }
}

/** A live conversation by voice. The student can interrupt the tutor at any time. */
export function LiveTalk({ id, put, callRef, onTimeUp, onUseText }: Props) {
  const [state, setState] = useState<CallState>({ step: 'ready' });
  const [left, setLeft] = useState<number | null>(null);
  const [level, setLevel] = useState(0);
  const latest = useRef({ onTimeUp, live: false });
  useEffect(() => {
    latest.current = { onTimeUp, live: state.step === 'live' };
  });

  // Leaving the screen ends the call.
  useFocusEffect(
    useCallback(() => {
      const call = new LiveCall(
        api,
        id,
        {
          onState: (next) => {
            setState(next);
            if (next.step === 'time_up') latest.current.onTimeUp();
          },
          onLine: put,
          onTutorLevel: () => {},
          onStudentLevel: setLevel,
          onSecondsLeft: setLeft,
        },
        (events) => new LiveAudio(events)
      );
      callRef.current = call;
      // Android turns the microphone off in the background, so do not let the time run on there.
      const watch = AppState.addEventListener('change', (next) => {
        if (next === 'background' && latest.current.live) void call.pause();
      });
      return () => {
        watch.remove();
        callRef.current = null;
        void call.hangUp();
        setState((current) => (current.step === 'ready' ? current : { step: 'paused' }));
      };
    }, [id, put, callRef])
  );

  const { step } = state;
  const live = step === 'live';
  const waiting = step === 'ready' || step === 'paused' || step === 'problem';

  return (
    <View style={styles.stage}>
      <TutorAvatar size={150} speaking={live && state.tutorSpeaking} />
      <View accessibilityLiveRegion="polite">
        <Heading style={styles.center}>{describe(state)}</Heading>
      </View>
      {left !== null && !waiting && <Label accessibilityLabel={`Time left: ${clock(left)}`}>{clock(left)}</Label>}
      {live && !state.muted && <Waveform level={level} />}
      {step === 'problem' && <Problem>{state.message}</Problem>}
      {step === 'problem' && state.code === 'microphone_blocked' && (
        <Button look="soft" label="Open settings" onPress={() => void Linking.openSettings()} />
      )}
      <View style={styles.buttons}>
        {waiting && (
          <Button
            icon={step === 'ready' ? Mic : Play}
            label={step === 'ready' ? 'Start talking' : step === 'paused' ? 'Continue' : 'Try again'}
            onPress={() => void callRef.current?.start()}
          />
        )}
        {live && (
          <>
            <Button
              look="soft"
              icon={state.muted ? MicOff : Mic}
              label={state.muted ? 'Unmute' : 'Mute'}
              onPress={() => callRef.current?.setMuted(!state.muted)}
            />
            <Button look="soft" icon={Pause} label="Pause" onPress={() => void callRef.current?.pause()} />
          </>
        )}
        {(waiting || live) && <Button look="soft" icon={Keyboard} label="Type or push to talk" onPress={onUseText} />}
      </View>
      <Body style={styles.small}>
        The tutor is an AI and its voice is made by a computer. Your voice goes to Google Gemini while you talk.
        Google may use it to improve its products, so keep private details out. KothaBolo keeps the text, not the
        sound.
      </Body>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', gap: 14, padding: 22, borderRadius: 28, backgroundColor: colors.primarySoft },
  center: { textAlign: 'center' },
  buttons: { alignSelf: 'stretch', gap: 10 },
  small: { fontSize: 15, lineHeight: 21 },
});
