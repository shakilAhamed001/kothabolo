import type { SupabaseClient } from '@supabase/supabase-js';
import { Square, SquareCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, type TextInputProps } from 'react-native';

import { colors } from '@/constants/theme';
import { ApiError } from '@/lib/client';
import { useSession } from '@/lib/session';
import { useAction } from '@/lib/use-load';
import { Button } from './button';
import { Field } from './field';
import { Notice } from './notice';
import { Screen } from './screen';
import { Problem } from './state';
import { TutorAvatar } from './tutor-avatar';
import { Body, Title } from './typography';

const fields = {
  name: { label: 'Your name', autoComplete: 'name', maxLength: 80 },
  email: { label: 'Email', autoComplete: 'email', keyboardType: 'email-address', autoCapitalize: 'none' },
  password: { label: 'Password', autoComplete: 'current-password', secureTextEntry: true },
  newPassword: {
    label: 'New password',
    autoComplete: 'new-password',
    secureTextEntry: true,
    maxLength: 72,
    hint: 'At least 8 characters',
  },
} satisfies Record<string, TextInputProps & { label: string; hint?: string }>;

type FieldName = keyof typeof fields;
type Values = Record<FieldName, string>;
type Auth = SupabaseClient['auth'];

/** Supabase's own messages are written for developers. */
const explanations: Record<string, string> = {
  invalid_credentials: 'That email and password do not match. Check both and try again.',
  email_not_confirmed: 'Your email is not confirmed yet. Open the link we sent you, then log in.',
  user_already_exists: 'There is already an account with this email. Log in instead.',
  email_address_invalid: 'This email address cannot be used. Check the spelling.',
  email_address_not_authorized:
    'The email service of KothaBolo is not set up for this address yet. Please contact support.',
  weak_password: 'This password is too easy to guess. Use a longer one.',
  over_email_send_rate_limit: 'Too many emails were sent. Wait an hour, then try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  signup_disabled: 'New accounts are closed at the moment.',
};

function check({ error }: { error: { code?: string; status?: number } | null }) {
  if (!error) return;
  throw new ApiError(
    error.code ?? 'login_failed',
    explanations[error.code ?? ''] ??
      (error.status
        ? 'This did not work. Please try again.'
        : 'KothaBolo could not be reached. Check your connection.')
  );
}

const kinds = {
  login: {
    title: 'Welcome back',
    about: 'Speak English. Build Confidence.',
    ask: ['email', 'password'],
    action: 'Log in',
    run: async (auth: Auth, { email, password }: Values) => {
      check(await auth.signInWithPassword({ email, password }));
      return ''; // The app moves on as soon as the student is logged in.
    },
  },
  register: {
    title: 'Create your account',
    about: 'Your account keeps your conversations and progress private to you.',
    ask: ['name', 'email', 'newPassword'],
    action: 'Create account',
    run: async (auth: Auth, { name, email, newPassword }: Values) => {
      if (newPassword.length < 8) throw new ApiError('weak_password', 'Use at least 8 characters for your password.');
      const result = await auth.signUp({ email, password: newPassword, options: { data: { name } } });
      check(result);
      return result.data.session
        ? ''
        : 'Check your email. We sent you a link that confirms your address. Open it, then come back and log in. If you already have an account, just log in.';
    },
  },
  forgot: {
    title: 'Reset your password',
    about: 'Enter your email. The link we send opens the KothaBolo website, where you choose a new password.',
    ask: ['email'],
    action: 'Send the link',
    run: async (auth: Auth, { email }: Values) => {
      check(await auth.resetPasswordForEmail(email));
      return 'If there is an account with this email, a link is on its way. Look in your spam folder too.';
    },
  },
} satisfies Record<string, { ask: FieldName[]; run: (auth: Auth, values: Values) => Promise<string>; [key: string]: unknown }>;

type Props = { kind: keyof typeof kinds; children?: React.ReactNode };

/** The login, registration and password screens. */
export function AccountForm({ kind, children }: Props) {
  const { auth, setIsNew } = useSession();
  const { title, about, ask, action, run: submit } = kinds[kind];
  const [values, setValues] = useState<Values>({ name: '', email: '', password: '', newPassword: '' });
  const [sent, setSent] = useState('');
  const { busy, error, run } = useAction();
  const [adult, setAdult] = useState(false);
  const complete = ask.every((id) => values[id].trim() !== '') && (kind !== 'register' || adult);

  const send = () =>
    run(async () => {
      setIsNew(kind === 'register');
      setSent(await submit(auth!, { ...values, name: values.name.trim(), email: values.email.trim() }));
    });

  return (
    <Screen edges={kind === 'login' ? ['top', 'bottom'] : ['bottom']}>
      {kind === 'login' && <TutorAvatar size={110} />}
      <Title>{title}</Title>
      <Body>{about}</Body>
      {sent !== '' ? (
        <Notice>{sent}</Notice>
      ) : (
        <>
          {ask.map((id) => (
            <Field
              key={id}
              {...fields[id]}
              editable={!busy}
              value={values[id]}
              onChangeText={(text) => setValues((current) => ({ ...current, [id]: text }))}
            />
          ))}
          {kind === 'register' && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: adult }}
              style={styles.adult}
              onPress={() => setAdult(!adult)}>
              {adult ? <SquareCheck color={colors.primary} /> : <Square color={colors.inkSoft} />}
              <Body>I am 18 or older</Body>
            </Pressable>
          )}
          {error !== '' && <Problem>{error}</Problem>}
          <Button label={busy ? 'One moment…' : action} disabled={busy || !complete || !auth} onPress={send} />
        </>
      )}
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  adult: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
});
