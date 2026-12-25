import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { ConfirmDelete } from '@/components/confirm-delete';
import { CorrectionCard } from '@/components/correction-card';
import { Details } from '@/components/details';
import { Screen } from '@/components/screen';
import { Loaded, Loading, Problem } from '@/components/state';
import { Body, Heading, Label, Title } from '@/components/typography';
import { WordCard } from '@/components/word-card';
import { card, colors } from '@/constants/theme';
import type { ConversationDetail } from '@/lib/client';
import { inMinutes, levels, longDate, nameOf } from '@/lib/practice';
import { api } from '@/lib/session';
import { useAction, useLoad } from '@/lib/use-load';

const ink = { color: colors.ink };

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const result = useLoad(useCallback(() => api.conversation(id), [id]));
  return (
    <Screen edges={['bottom']}>
      <Loaded result={result}>{(detail) => <Report detail={detail} onChange={result.setData} />}</Loaded>
    </Screen>
  );
}

function Points({ title, points }: { title: string; points: string[] }) {
  return (
    <View style={card}>
      <Heading>{title}</Heading>
      {points.map((point) => (
        <Body key={point} style={ink}>
          • {point}
        </Body>
      ))}
    </View>
  );
}

type Props = { detail: ConversationDetail; onChange: (detail: ConversationDetail) => void };

function Report({ detail, onChange }: Props) {
  const { id, topic, level, started_at, voice_seconds, messages, corrections, report, status } = detail;
  const writing = useAction();
  const spoke = messages.some(({ role }) => role === 'student');

  return (
    <>
      <View>
        <Title>{topic}</Title>
        <Body>
          {longDate(started_at)}, {nameOf(levels, level).toLowerCase()}
          {voice_seconds > 0 && `, ${inMinutes(voice_seconds)} spoken`}
        </Body>
      </View>
      {status === 'active' && (
        <Button
          label="Continue this conversation"
          onPress={() => router.replace({ pathname: '/tutor/[id]', params: { id } })}
        />
      )}
      {status === 'ended' && !spoke && <Body>There is no report, because you did not say anything this time.</Body>}
      {status === 'ended' && spoke && !report && (
        <>
          <Body>Your report is not written yet.</Body>
          {writing.error !== '' && <Problem>{writing.error}</Problem>}
          {writing.busy ? (
            <Loading>Writing your report…</Loading>
          ) : (
            <Button
              label="Write my report"
              onPress={() => writing.run(async () => onChange(await api.writeReport(id)))}
            />
          )}
        </>
      )}
      {report && (
        <>
          <Body style={ink}>{report.summary}</Body>
          <Points title="What went well" points={report.strengths} />
          <Points title="What to work on" points={report.improvements} />
          <View style={card}>
            <Heading>Fluency</Heading>
            <Body style={ink}>{report.fluency}</Body>
            <Body>An estimate from your words, not an official score.</Body>
          </View>
          <View style={card}>
            <Heading>Talk about this next</Heading>
            <Label>{report.next_topic}</Label>
            <Body>{report.next_reason}</Body>
            <Button
              look="soft"
              label="Start with this topic"
              onPress={() => router.navigate({ pathname: '/topics', params: { topic: report.next_topic } })}
            />
          </View>
        </>
      )}
      {corrections.length > 0 && <Heading>Corrections</Heading>}
      {corrections.map((correction) => (
        <CorrectionCard key={correction.id} correction={correction} />
      ))}
      {report && report.better_expressions.length > 0 && (
        <View style={card}>
          <Heading>Say it even better</Heading>
          {report.better_expressions.map(({ said, better }) => (
            <View key={said}>
              <Body>You said: {said}</Body>
              <Label>{better}</Label>
            </View>
          ))}
        </View>
      )}
      {report && report.new_words.length > 0 && <Heading>Words for this topic</Heading>}
      {report?.new_words.map((word) => (
        <WordCard key={word.id} word={word} />
      ))}
      {messages.length > 0 && (
        <Details title="Read the whole conversation">
          {messages.map((message) => (
            <View key={message.id}>
              <Label>{message.role === 'student' ? 'You' : 'Tutor'}</Label>
              <Body>{message.content}</Body>
            </View>
          ))}
        </Details>
      )}
      <ConfirmDelete
        title="Delete this conversation"
        about="The conversation, its report and its corrections disappear forever."
        onConfirm={async () => {
          await api.deleteConversation(id);
          router.back();
        }}
      />
    </>
  );
}
