import { Redirect, useLocalSearchParams } from 'expo-router';

import { Picker } from '@/components/picker';
import { kinds } from '@/lib/practice';

/** Daily conversation, interview practice and business English. */
export default function KindScreen() {
  const params = useLocalSearchParams<{ kind: string }>();
  const kind = kinds.find(({ id }) => id === params.kind);
  if (!kind) return <Redirect href="/practice" />;
  return (
    <Picker
      title={kind.name}
      about={kind.about}
      kind={kind.id}
      ask={kind.ask}
      placeholder="Type your own, or pick one"
      personality={kind.personality}
      ideas={kind.ideas.map((title) => ({ title }))}
      edges={['bottom']}
    />
  );
}
