import Image from "next/image";
import Link from "next/link";
import mark from "@/app/icon.svg";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex min-h-12 items-center gap-2.5 rounded-xl text-xl font-bold">
      <Image src={mark} alt="" width={36} height={36} unoptimized />
      KothaBolo
    </Link>
  );
}
