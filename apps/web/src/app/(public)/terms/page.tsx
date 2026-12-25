import type { Metadata } from "next";
import { Article } from "@/components/article";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <Article title="Terms and conditions">
      <div className="mt-6">
        <Notice>
          This page describes what KothaBolo really does today. A lawyer has not reviewed it yet, and that
          should happen before KothaBolo opens to the public.
        </Notice>
      </div>
      <h2>Using KothaBolo</h2>
      <p>
        KothaBolo is for practising English. Please don’t use it to harm or harass others, break the law,
        or try to get into other people’s accounts.
      </p>
      <h2>Who can use KothaBolo</h2>
      <p>
        You must be 18 or older. The tutor runs on the free version of Google Gemini, and Google’s rules do
        not allow it for younger people, or for people in the European Economic Area, Switzerland or the
        United Kingdom.
      </p>
      <h2>The tutor is an AI</h2>
      <p>
        It can make mistakes, including in its corrections. Do not rely on it for medical, legal or
        financial advice. Level estimates are not official certificates.
      </p>
      <h2>Your account</h2>
      <p>
        Keep your password to yourself. You can delete your account at any time on the Profile page.
      </p>
      <h2>Payments</h2>
      <p>
        Nothing is for sale today. The daily limits of the Free plan may change. Prices, renewals and refunds will be explained here before any paid
        plan opens.
      </p>
    </Article>
  );
}
