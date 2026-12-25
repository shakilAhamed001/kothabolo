import type { Metadata } from "next";
import { Article } from "@/components/article";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  return (
    <Article title="Contact and support">
      {email ? (
        <>
          <p>
            Write to <a href={`mailto:${email}`}>{email}</a>.
          </p>
          <p>
            If something is not working, tell us what you were doing, what you saw, and whether you use a
            phone or a computer. Please never send your password.
          </p>
        </>
      ) : (
        <p>KothaBolo does not have a support address yet. It will appear here before the app opens.</p>
      )}
    </Article>
  );
}
