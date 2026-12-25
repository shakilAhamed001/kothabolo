import { useState } from 'react';
import { View } from 'react-native';

import { BackendStatus } from '@/components/backend-status';
import { Button } from '@/components/button';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Details } from '@/components/details';
import { Field } from '@/components/field';
import { LinkRow } from '@/components/link-row';
import { Screen } from '@/components/screen';
import { Problem } from '@/components/state';
import { Body, Title } from '@/components/typography';
import { card } from '@/constants/theme';
import { api, useMe, useSession } from '@/lib/session';
import { useAction } from '@/lib/use-load';

export default function ProfileScreen() {
  const [me, setMe] = useMe();
  const { auth } = useSession();
  const [name, setName] = useState(me.display_name);
  const { busy, error, run } = useAction();
  const logOut = () => void auth?.signOut({ scope: 'local' });
  const changed = name.trim() !== '' && name.trim() !== me.display_name;

  return (
    <Screen>
      <Title>Profile</Title>
      <View style={card}>
        <Field label="Your name" autoComplete="name" maxLength={80} value={name} onChangeText={setName} />
        {error !== '' && <Problem>{error}</Problem>}
        <Button
          label={busy ? 'Saving…' : 'Save'}
          disabled={busy || !changed}
          onPress={() => run(async () => setMe(await api.rename(name.trim())))}
        />
      </View>
      <View>
        <LinkRow href="/settings" title="Settings" about="Your tutor, corrections, accent and speed" />
        <LinkRow href="/history" title="Your conversations" about="Read reports and transcripts again" />
        <LinkRow href="/subscription" title="Your plan" about="What you can use each day" />
      </View>
      <Button look="soft" label="Log out" onPress={logOut} />
      <Details title="Delete my data or my account">
        <Body>
          Deleting your learning data removes every conversation, correction, saved word and all progress.
          Your account and settings stay.
        </Body>
        <ConfirmDelete
          title="Delete my learning data"
          about="This cannot be undone."
          onConfirm={api.deleteLearningData}
        />
        <ConfirmDelete
          title="Delete my account"
          about="This removes your account and everything in it, forever."
          onConfirm={async () => {
            await api.deleteAccount();
            logOut();
          }}
        />
      </Details>
      {__DEV__ && <BackendStatus />}
    </Screen>
  );
}
