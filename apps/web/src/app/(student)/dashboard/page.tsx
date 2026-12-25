import type { Metadata } from "next";
import { DashboardPage } from "@/components/dashboard";

export const metadata: Metadata = { title: "Home" };

export default function Dashboard() {
  return <DashboardPage />;
}
