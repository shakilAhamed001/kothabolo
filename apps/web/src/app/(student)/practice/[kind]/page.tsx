import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KindPage } from "@/components/topic-picker";
import { kinds } from "@/lib/practice";

const find = async (params: PageProps<"/practice/[kind]">["params"]) => {
  const { kind } = await params;
  return kinds.find(({ id }) => id === kind);
};

export const generateStaticParams = () => kinds.map(({ id }) => ({ kind: id }));

export async function generateMetadata({ params }: PageProps<"/practice/[kind]">): Promise<Metadata> {
  return { title: (await find(params))?.name };
}

export default async function Kind({ params }: PageProps<"/practice/[kind]">) {
  if (!(await find(params))) notFound();
  return <KindPage />;
}
