import { useState } from 'react';
import type { TextInputProps } from 'react-native';

import { available } from '@/lib/availability';
import { Button } from './button';
import { Field } from './field';
import { Notice } from './notice';
import { Screen } from './screen';
import { Body, Title } from './typography';

const fields = {
  name: { label: 'Your name', autoComplete: 'name' },
  email: { label: 'Email', autoComplete: 'email', keyboardType: 'email-address', autoCapitalize: 'none' },
  password: { label: 'Password', autoComplete: 'current-password', secureTextEntry: true },
  newPassword: {
    label: 'Password',
    autoComplete: 'new-password',
    secureTextEntry: true,
    hint: 'At least 8 characters',
  },
} satisfies Record<string, TextInputProps & { label: string; hint?: string }>;

type FieldName = keyof typeof fields;
type Props = {
  title: string;
  about?: string;
  ask: FieldName[];
  action: string;
  children: React.ReactNode;
};

/** The login, registration and password screens. Phase 3 connects them to Supabase. */
export function AccountForm({ title, about, ask, action, children }: Props) {
  const [values, setValues] = useState<Partial<Record<FieldName, string>>>({});
  const open = available.accounts;
  return (
    <Screen edges={['bottom']}>
      <Title>{title}</Title>
      {about && <Body>{about}</Body>}
      {!open && <Notice>Accounts are not open yet. You can still look around and choose a topic.</Notice>}
      {ask.map((id) => (
        <Field
          key={id}
          {...fields[id]}
          editable={open}
          value={values[id] ?? ''}
          onChangeText={(text) => setValues((current) => ({ ...current, [id]: text }))}
        />
      ))}
      <Button label={action} disabled={!open} onPress={() => {}} />
      {children}
    </Screen>
  );
}
