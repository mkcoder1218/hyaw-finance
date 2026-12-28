import { Geist } from "next/font/google";
import "./globals.css";
import type { ReactNode } from "react";

const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-sans"
});

export const metadata = {
  title: "Hyaw Finance",
  description: "Simple finance workspaces"
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={geist.variable}>{children}</body>
    </html>
  );
}
