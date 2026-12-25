import "./globals.css";
import { Geist } from "next/font/google";
import Nav from "./Nav";
const font = Geist({ subsets: ["latin"] });
export const metadata = { title: "Smash or Pass" }; 
export const viewport = { viewportFit: "cover" as const, themeColor: "#f6f6f4" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en">


<body className={font.className}><div className="shell"><Nav />{children}</div></body>
</html>;
}
