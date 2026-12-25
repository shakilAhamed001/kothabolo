import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";
import { AccountPage } from "@/components/account-page";

export const metadata: Metadata = { title: "Create an account" };

export default function Register() {
  return (
    <AccountPage
      title="Create your account"
      about="Your account keeps your conversations and progress private to you."
      form={<AccountForm kind="register" />}
    >
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
      <p className="text-muted">
        You must be 18 or older. By creating an account you accept the <Link href="/terms">terms</Link> and the{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>
    </AccountPage>
  );
}
