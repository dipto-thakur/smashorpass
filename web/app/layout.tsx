// web/app/layout.tsx
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Nav from "./Nav";

const font = Geist({ subsets: ["latin"] });
const name = "Smash or Pass";
const description = "Vote, see the score, share it.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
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
  return (
    <html lang="en">
      <body className={font.className}>
        <div className="shell !pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
          <Nav />
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}