import type { Metadata } from "next";
import Link from "next/link";
import { NewPasswordForm } from "@/components/account-form";
import { AccountPage } from "@/components/account-page";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPassword() {
  return (
    <AccountPage
      title="Choose a new password"
      form={<NewPasswordForm />}
    >
      <p>
        <Link href="/forgot-password">Send me a new link</Link>
      </p>
    </AccountPage>
  );
}
