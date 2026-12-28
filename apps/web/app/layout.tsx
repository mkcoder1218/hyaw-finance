import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Hyaw Finance",
  description: "Simple finance workspaces"
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
