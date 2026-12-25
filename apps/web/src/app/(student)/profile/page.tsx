import type { Metadata } from "next";
import { ProfilePage } from "@/components/profile";

export const metadata: Metadata = { title: "Profile" };

export default function Profile() {
  return <ProfilePage />;
}
