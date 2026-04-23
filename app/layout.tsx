import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShapeCode — Design to Code",
  description: "Draw shapes. Get SVG + Tailwind instantly.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="h-screen w-screen bg-studio-bg text-studio-text antialiased">
        {children}
      </body>
    </html>
  );
}
