import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";
import { AccountPage } from "@/components/account-page";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPassword() {
  return (
    <AccountPage
      title="Reset your password"
      about="Enter your email and we will send you a link to choose a new password."
      form={<AccountForm kind="forgot" />}
    >
      <p>
        <Link href="/login">Back to log in</Link>
      </p>
    </AccountPage>
  );
}
