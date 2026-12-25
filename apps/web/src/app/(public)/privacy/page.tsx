import type { Metadata } from "next";
import { Article } from "@/components/article";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <Article title="Privacy">
      <div className="mt-6">
        <Notice>
          This page describes what KothaBolo really does today. A lawyer has not reviewed it yet, and that
          should happen before KothaBolo opens to the public.
        </Notice>
      </div>
      <h2>What KothaBolo keeps</h2>
      <ul>
        <li>Your email address and a scrambled form of your password, so you can log in.</li>
        <li>Your name and settings.</li>
        <li>
          The text of your conversations, your corrections, reports, saved words, challenge answers and
          pronunciation results.
        </li>
        <li>How much you practise and use each day.</li>
      </ul>
      <p>
        This is stored with Supabase, our database provider. Other students cannot see any of it. The team
        that runs KothaBolo can access the database when that is needed to keep it working.
      </p>
      <h2>Your voice</h2>
      <ul>
        <li>KothaBolo uses your microphone only after you press a button and your device allows it.</li>
        <li>
          In a live conversation the sound goes straight from your browser to Google. With push to talk,
          pronunciation and spoken challenges, it goes through our server to Google.
        </li>
        <li>We do not store recordings. We store the written text of what was said.</li>
        <li>The microphone test on the Practice page stays on your device.</li>
      </ul>
      <h2>What Google receives</h2>
      <ul>
        <li>What you say or write, and earlier parts of the same conversation.</li>
        <li>Your level, tutor settings, topics, saved words and the kinds of mistakes you make often.</li>
        <li>Not your name or email, unless you say them yourself.</li>
      </ul>
      <p>
        Our tutor is Google Gemini. KothaBolo uses its free version. That means Google may use what you say
        and write to improve its products, and people who work for Google may read or hear parts of it. Do
        not tell the tutor anything private, such as addresses, passwords, bank details or health problems.
        Google explains this in the <a href="https://ai.google.dev/gemini-api/terms">Gemini API terms</a>.
      </p>
      <h2>Your choices</h2>
      <p>
        On the Profile page you can delete your learning data or your whole account. This happens at once.
        Our database provider may keep backups for a short time after that.
      </p>
      <h2>Cookies and tracking</h2>
      <p>
        KothaBolo has no advertising and no tracking. Your browser stores your login and your colour theme
        on your device.
      </p>
    </Article>
  );
}
