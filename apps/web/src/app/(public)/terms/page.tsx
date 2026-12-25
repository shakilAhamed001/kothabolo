import type { Metadata } from "next";
import { Article } from "@/components/article";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <Article title="Terms and conditions">
      <div className="mt-6">
        <Notice>
          This is a draft for the version still being built. It will be completed and reviewed before
          KothaBolo opens to students.
        </Notice>
      </div>
      <h2>Using KothaBolo</h2>
      <p>
        KothaBolo is for practising English. Please don’t use it to harm or harass others, break the law,
        or try to get into other people’s accounts.
      </p>
      <h2>The tutor is an AI</h2>
      <p>
        It can make mistakes, including in its corrections. Do not rely on it for medical, legal or
        financial advice. Level estimates are not official certificates.
      </p>
      <h2>Payments</h2>
      <p>
        Nothing is for sale today. Prices, renewals and refunds will be explained here before any paid
        plan opens.
      </p>
    </Article>
  );
}
