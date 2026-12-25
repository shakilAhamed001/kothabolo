import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { LinkRow } from '@/components/link-row';
import { Screen } from '@/components/screen';
import { Loaded, Problem } from '@/components/state';
import { Body, Title } from '@/components/typography';
import type { Conversation } from '@/lib/client';
import { inMinutes, longDate } from '@/lib/practice';
import { api } from '@/lib/session';
import { useAction, useLoad } from '@/lib/use-load';

const PAGE = 20;
const loadFirst = () => api.conversations();

export default function HistoryScreen() {
  const first = useLoad(loadFirst);
  return (
    <Screen edges={['bottom']}>
      <Title>Your conversations</Title>
      <Loaded result={first}>{(list) => <List key={list[0]?.id} first={list} />}</Loaded>
    </Screen>
  );
}

function List({ first }: { first: Conversation[] }) {
  const [more, setMore] = useState<Conversation[]>([]);
  const [finished, setFinished] = useState(first.length < PAGE);
  const { busy, error, run } = useAction();
  const all = [...first, ...more];

  if (all.length === 0) return <Body>You have not talked yet. Your conversations stay here.</Body>;
  return (
    <>
      <View>
        {all.map(({ id, topic, started_at, status, voice_seconds }) => (
          <LinkRow
            key={id}
            href={{ pathname: status === 'active' ? '/tutor/[id]' : '/report/[id]', params: { id } }}
            title={topic}
            about={[
              longDate(started_at),
              voice_seconds > 0 ? `${inMinutes(voice_seconds)} spoken` : '',
              status === 'active' ? 'not finished' : '',
            ]
              .filter(Boolean)
              .join(', ')}
          />
        ))}
      </View>
      {error !== '' && <Problem>{error}</Problem>}
      {!finished && (
        <Button
          look="soft"
          label={busy ? 'Loading…' : 'Show older conversations'}
          disabled={busy}
          onPress={() =>
            run(async () => {
              const next = await api.conversations(all.at(-1)!.started_at);
              setMore([...more, ...next]);
              setFinished(next.length < PAGE);
            })
          }
        />
      )}
    </>
  );
}
