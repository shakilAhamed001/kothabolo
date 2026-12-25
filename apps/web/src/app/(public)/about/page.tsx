import type { Metadata } from "next";
import { Article } from "@/components/article";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <Article title="You learn to speak by speaking">
      <p>
        Many people study English for years and still freeze when someone asks them a question. They know
        the grammar. What they are missing is a place to practise without feeling judged.
      </p>
      <p>
        KothaBolo is that place. <span lang="bn">কথা বলো</span> means “talk” in Bangla. You choose a
        topic, the tutor asks a question, and you talk. If you make a mistake, the tutor shows you a
        better way to say it and carries on.
      </p>
      <h2>How the tutor corrects you</h2>
      <p>
        It does not stop you after every sentence. It picks the mistakes that change your meaning or that
        you make again and again, and explains them in simple words.
      </p>
      <h2>What KothaBolo is not</h2>
      <p>
        KothaBolo is an AI, not a person, and it can be wrong. Its view of your level is an estimate. It
        is not an official CEFR, IELTS or school result.
      </p>
    </Article>
  );
}
