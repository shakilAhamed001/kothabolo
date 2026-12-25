import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";
import { AccountPage } from "@/components/account-page";

export const metadata: Metadata = { title: "Log in" };

export default function Login() {
  return (
    <AccountPage
      title="Welcome back"
      form={<AccountForm kind="login" />}
    >
      <p>
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p>
        New here? <Link href="/register">Create an account</Link>
      </p>
    </AccountPage>
  );
}
