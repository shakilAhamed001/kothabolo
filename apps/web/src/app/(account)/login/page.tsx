import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";

export const metadata: Metadata = { title: "Log in" };

export default function Login() {
  return (
    <AccountForm title="Welcome back" ask={["email", "password"]} action="Log in">
      <p>
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p>
        New here? <Link href="/register">Create an account</Link>
      </p>
    </AccountForm>
  );
}
