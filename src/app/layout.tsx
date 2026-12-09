import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { TabBar } from "@/components/tab-bar";
import { getCampusUnreadCount, getSession, getUnreadCount } from "@/lib/data";
import { connection } from "next/server";
import { hasSupabase } from "@/lib/supabase/env";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Campus Lost & Found", template: "%s · Campus Lost & Found" },
  description: "Report lost items, post what you found, and get your things back on campus.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f4" },
    { media: "(prefers-color-scheme: dark)", color: "#111214" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Every page depends on who is signed in, so always render per request.
  await connection();
  const [session, personalUnread, campusUnread] = await Promise.all([getSession(), getUnreadCount(), getCampusUnreadCount()]);
  // The bell counts your own alerts plus new public campus activity.
  const unread = personalUnread + campusUnread;
  const signedIn = Boolean(session);

  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${bricolage.variable}`}>
      <body className="min-h-[100dvh]">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-ctl focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
        >
          Skip to content
        </a>
        {!hasSupabase && (
          <div role="status" className="border-b border-line bg-accent-soft px-4 py-2 text-center text-sm text-ink">
            Preview mode: the database isn&apos;t connected, so lists are empty and forms won&apos;t save.
          </div>
        )}
        <SiteHeader signedIn={signedIn} unread={unread} name={session?.profile?.full_name ?? ""} />
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-32 pt-4 sm:px-6 md:pb-20 md:pt-8">
          {children}
        </main>
        <TabBar unread={unread} />
      </body>
    </html>
  );
}
