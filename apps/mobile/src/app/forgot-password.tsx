import { AccountForm } from '@/components/account-form';

export default function ForgotPasswordScreen() {
  return (
    <AccountForm
      title="Reset your password"
      about="Enter your email and we will send you a link to choose a new password."
      ask={['email']}
      action="Send the link">
      {null}
    </AccountForm>
  );
}
