import type { Metadata } from "next";
import { Anek_Bangla } from "next/font/google";
import { SessionProvider } from "@/lib/session";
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

// Runs before the page is drawn, so the dark theme never flashes white first.
const applyTheme = `try{document.documentElement.dataset.theme=localStorage.getItem("kothabolo-theme")||"light"}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anekBangla.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <script dangerouslySetInnerHTML={{ __html: applyTheme }} />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
