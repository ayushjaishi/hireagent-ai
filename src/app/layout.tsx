import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "HireAgent AI — Job Search Copilot",
  description: "Your AI-powered job search and application workspace."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
