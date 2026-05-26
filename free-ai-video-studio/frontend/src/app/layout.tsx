import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Free AI Video Studio",
  description: "Local-first AI video generation studio",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
