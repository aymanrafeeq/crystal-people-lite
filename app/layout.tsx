import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crystal People Lite",
  description: "Monthly performance check-ins for Crystal Group teams",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
