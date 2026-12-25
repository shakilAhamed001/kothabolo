import { router } from 'expo-router';

import { BackendStatus } from '@/components/backend-status';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Body, Title } from '@/components/typography';

export default function ProfileScreen() {
  return (
    <Screen>
      <Title>Profile</Title>
      <Body>
        You are not logged in. With an account, KothaBolo remembers your level, your tutor and your
        progress on every device.
      </Body>
      <Button label="Create an account" onPress={() => router.push('/register')} />
      <Button look="soft" label="Log in" onPress={() => router.push('/login')} />
      {__DEV__ && <BackendStatus />}
    </Screen>
  );
}
