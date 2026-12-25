import type { Metadata } from "next";
import { Article } from "@/components/article";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <Article title="Privacy">
      <div className="mt-6">
        <Notice>
          This is a draft for the version still being built. It will be completed and reviewed before
          KothaBolo opens to students.
        </Notice>
      </div>
      <h2>What happens today</h2>
      <ul>
        <li>There are no accounts, so KothaBolo does not store your name, email or password.</li>
        <li>
          The microphone check runs only on your device. The sound is not recorded and is not sent
          anywhere.
        </li>
        <li>A topic you type becomes part of the page address. It is not saved to an account.</li>
      </ul>
      <h2>What we have decided for the full version</h2>
      <ul>
        <li>Your conversations and progress will be private to your account.</li>
        <li>KothaBolo will ask before it uses your microphone.</li>
        <li>Voice recordings will not be kept unless you clearly agree.</li>
        <li>You will be able to delete your account and your data.</li>
        <li>
          Conversations will be processed by OpenAI, which provides the AI. This page will explain
          exactly what is sent before that feature opens.
        </li>
      </ul>
    </Article>
  );
}
