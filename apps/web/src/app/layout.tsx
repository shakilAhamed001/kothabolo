import type { Metadata } from "next";
import { Anek_Bangla } from "next/font/google";
import "./globals.css";

// One font that covers both English and Bangla letters.
const anekBangla = Anek_Bangla({
  variable: "--font-anek-bangla",
  subsets: ["latin", "bengali"],
});

export const metadata: Metadata = {
  title: {
    default: "KothaBolo | Speak English. Build Confidence.",
    template: "%s | KothaBolo",
  },
  description: "An AI English speaking tutor you can talk to about anything.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anekBangla.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
