import { router } from 'expo-router';

import { AccountForm } from '@/components/account-form';
import { Button } from '@/components/button';
import { addressCanChange, useSession } from '@/lib/session';

export default function LoginScreen() {
  const { chooseServer } = useSession();
  return (
    <AccountForm kind="login">
      <Button look="soft" label="Create an account" onPress={() => router.push('/register')} />
      <Button look="soft" label="Forgot your password?" onPress={() => router.push('/forgot-password')} />
      {addressCanChange && (
        <Button look="soft" label="Change the server address" onPress={chooseServer} />
      )}
    </AccountForm>
  );
}
