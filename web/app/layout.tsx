import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { preconnect } from "react-dom";
import MotionProvider from "@/components/motion/MotionProvider";
import Nav from "./Nav";
import { Analytics } from "@vercel/analytics/next"

const font = Geist({ subsets: ["latin"], display: "swap" });
const name = "Pass or Smash";
const description = "Vote, see the score, share it.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: name, template: `%s · ${name}` },
  description,
  applicationName: name,
  openGraph: { siteName: name, title: name, description, type: "website" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f6f4",
  colorScheme: "light",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  preconnect("https://ik.imagekit.io"); // faster first photo

  return (
    <html lang="en">
      <body className={font.className}>
        <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">
          Skip to content
        </a>
        <MotionProvider>
          <div className="shell !pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
            <Nav />
            <main id="main">{children}</main>
          </div>
        </MotionProvider>
        <Analytics/>
      </body>
    </html>
  );
}