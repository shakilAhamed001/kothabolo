import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPassword() {
  return (
    <AccountForm
      title="Reset your password"
      about="Enter your email and we will send you a link to choose a new password."
      ask={["email"]}
      action="Send the link"
    >
      <p>
        <Link href="/login">Back to log in</Link>
      </p>
    </AccountForm>
  );
}
