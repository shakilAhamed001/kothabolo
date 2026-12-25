import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";

export const metadata: Metadata = { title: "Create an account" };

export default function Register() {
  return (
    <AccountForm
      title="Create your account"
      about="Your account keeps your conversations and progress private to you."
      ask={["name", "email", "newPassword"]}
      action="Create account"
    >
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </AccountForm>
  );
}
