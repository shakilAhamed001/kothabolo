import Image from "next/image";
import { SetupStatus } from "@/components/setup-status";
import logo from "./icon.svg";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-12 px-5 py-12 md:grid-cols-2 md:items-center md:gap-16">
      <div>
        <div className="flex items-center gap-3">
          <Image src={logo} alt="" width={44} height={44} unoptimized />
          <h1 className="text-2xl font-bold">KothaBolo</h1>
        </div>
        <p lang="bn" className="mt-8 text-7xl leading-tight font-bold text-primary sm:text-8xl">
          কথা বলো
        </p>
        <p className="mt-4 text-2xl font-semibold text-balance">Speak English. Build Confidence.</p>
      </div>
      <SetupStatus />
    </main>
  );
}
