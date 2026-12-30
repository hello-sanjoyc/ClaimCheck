import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/globals.css";
import { App } from "./App";

export const metadata: Metadata = {
  title: "ClaimCheck",
  description: "Hospital bill validation for health insurers (demo with fictional data).",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen font-sans antialiased">
        <App>{children}</App>
      </body>
    </html>
  );
}
