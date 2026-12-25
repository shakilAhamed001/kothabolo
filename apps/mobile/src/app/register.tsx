import { router } from 'expo-router';

import { AccountForm } from '@/components/account-form';
import { Button } from '@/components/button';

export default function RegisterScreen() {
  return (
    <AccountForm
      title="Create your account"
      about="Your account keeps your conversations and progress private to you."
      ask={['name', 'email', 'newPassword']}
      action="Create account">
      <Button look="soft" label="I already have an account" onPress={() => router.replace('/login')} />
    </AccountForm>
  );
}
