import { router, useLocalSearchParams } from 'expo-router';
import { AudioLines, SendHorizontal, Volume2, VolumeX } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Button } from '@/components/button';
import { CorrectionCard } from '@/components/correction-card';
import { Field } from '@/components/field';
import { LiveTalk } from '@/components/live-talk';
import { RecordButton } from '@/components/record-button';
import { Screen } from '@/components/screen';
import { Loaded, Loading, Problem } from '@/components/state';
import { TutorAvatar } from '@/components/tutor-avatar';
import { Body, Title } from '@/components/typography';
import { WordCard } from '@/components/word-card';
import { colors } from '@/constants/theme';
import type { ConversationDetail } from '@/lib/client';
import { canTalkLive } from '@/lib/live-audio';
import type { LiveCall } from '@/lib/live-call';
import { levels, nameOf, personalities } from '@/lib/practice';
import { api } from '@/lib/session';
import { useSpeech } from '@/lib/speech';
import { useConversation } from '@/lib/use-conversation';
import { useAction, useLoad } from '@/lib/use-load';

const openReport = (id: string) => router.replace({ pathname: '/report/[id]', params: { id } });

export default function TutorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const result = useLoad(useCallback(() => api.conversation(id), [id]));
  if (!result.data) {
    return (
      <Screen edges={['bottom']}>
        <Loaded result={result}>{() => null}</Loaded>
      </Screen>
    );
  }
  return <Talk key={id} detail={result.data} />;
}

function Talk({ detail }: { detail: ConversationDetail }) {
  const [aloud, setAloud] = useState(detail.mode === 'voice');
  const [typing, setTyping] = useState(detail.mode === 'text' || !canTalkLive);
  const call = useRef<LiveCall | null>(null);
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const speech = useSpeech();
  const ending = useAction();
  const talk = useConversation(api, detail, (reply) => {
    if (aloud) speech.say(reply);
  });
  const { open } = talk;
  const empty = talk.lines.length === 0;
  const thinking = talk.step === 'thinking';
  const ended = detail.status === 'ended';

  // The tutor starts the conversation. In a live call it does that by voice.
  const asked = useRef(false);
  useEffect(() => {
    if (ended || !typing || !empty || asked.current) return;
    asked.current = true;
    void Promise.resolve().then(open);
  }, [empty, ended, open, typing]);

  const end = () =>
    ending.run(async () => {
      speech.stop();
      await call.current?.hangUp();
      await api.endConversation(detail.id);
      openReport(detail.id);
    });

  if (ended) {
    return (
      <Screen edges={['bottom']}>
        <Title>{detail.topic}</Title>
        <Body>This conversation is finished.</Body>
        <Button label="Read the report" onPress={() => openReport(detail.id)} />
      </Screen>
    );
  }
  if (ending.busy) {
    return (
      <Screen edges={['bottom']}>
        <Loading>Writing your report…</Loading>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']} scrollRef={scroll}>
      <View>
        <Title>{detail.topic}</Title>
        <Body>
          {nameOf(levels, detail.level)}, {nameOf(personalities, detail.personality).toLowerCase()}
        </Body>
      </View>
      {typing ? (
        <View style={styles.stage}>
          <TutorAvatar size={120} speaking={speech.speaking} />
        </View>
      ) : (
        <LiveTalk
          id={detail.id}
          put={talk.put}
          callRef={call}
          onTimeUp={end}
          onUseText={() => {
            void call.current?.hangUp();
            setTyping(true);
          }}
        />
      )}

      <View style={styles.lines} onLayout={() => scroll.current?.scrollToEnd({ animated: true })}>
        {talk.lines.map((line) => (
          <View key={line.id} style={styles.turn}>
            <Body
              accessibilityLabel={`${line.role === 'student' ? 'You' : 'Tutor'}: ${line.text}`}
              style={[styles.bubble, line.role === 'student' ? styles.student : styles.tutor]}>
              {line.text}
            </Body>
            {line.corrections.map((correction) => (
              <CorrectionCard key={correction.id} correction={correction} />
            ))}
            {line.newWord && <WordCard word={line.newWord} />}
          </View>
        ))}
        {talk.waiting && <Body style={[styles.bubble, styles.student, styles.waiting]}>{talk.waiting}</Body>}
        {thinking && <Loading>The tutor is thinking…</Loading>}
      </View>

      {talk.step === 'failed' && (
        <>
          <Problem retry={talk.retry}>{talk.error}</Problem>
          {!empty && (
            <Button
              look="soft"
              label="Say something else"
              onPress={() => {
                if (talk.waiting) setText(talk.waiting);
                talk.giveUp();
              }}
            />
          )}
        </>
      )}
      {typing && (
        <>
          <RecordButton label="Press and speak" disabled={thinking} onRecording={talk.sayAloud} />
          <Field
            label="Or type"
            placeholder="Stuck on a word? Use Bangla."
            multiline
            maxLength={1000}
            value={text}
            onChangeText={setText}
          />
          <Button
            look="soft"
            icon={SendHorizontal}
            label="Send"
            disabled={thinking || !text.trim()}
            onPress={() => {
              void talk.say(text.trim());
              setText('');
            }}
          />
          <Button
            look="soft"
            icon={aloud ? Volume2 : VolumeX}
            label={aloud ? 'Replies are read aloud' : 'Replies are silent'}
            onPress={() => {
              speech.stop();
              setAloud(!aloud);
            }}
          />
          {canTalkLive && (
            <Button
              look="soft"
              icon={AudioLines}
              label="Talk live"
              disabled={thinking}
              onPress={() => {
                speech.stop();
                setTyping(false);
              }}
            />
          )}
        </>
      )}
      {ending.error !== '' && <Problem retry={end}>{ending.error}</Problem>}
      <Button look="danger" label="End and see my report" onPress={end} />
      {typing && (
        <Body style={styles.small}>
          The tutor is an AI and can make mistakes. You hear your phone’s own voice. Your recording goes to
          Google to be written down. KothaBolo keeps the text, not the sound. Google may use what you say to
          improve its products, so keep private details out.
        </Body>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', padding: 22, borderRadius: 28, backgroundColor: colors.primarySoft },
  lines: { gap: 12 },
  turn: { gap: 8 },
  bubble: { maxWidth: '88%', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 22, color: colors.ink, overflow: 'hidden' },
  student: { alignSelf: 'flex-end', backgroundColor: colors.primarySoft },
  tutor: { alignSelf: 'flex-start', backgroundColor: colors.card },
  waiting: { opacity: 0.7 },
  small: { fontSize: 15, lineHeight: 21 },
});
