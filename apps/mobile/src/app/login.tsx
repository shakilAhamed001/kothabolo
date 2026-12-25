import { router } from 'expo-router';

import { AccountForm } from '@/components/account-form';
import { Button } from '@/components/button';

export default function LoginScreen() {
  return (
    <AccountForm title="Welcome back" ask={['email', 'password']} action="Log in">
      <Button look="soft" label="Create an account" onPress={() => router.replace('/register')} />
      <Button look="soft" label="Forgot your password?" onPress={() => router.push('/forgot-password')} />
    </AccountForm>
  );
}
