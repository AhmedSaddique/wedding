import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, Great_Vibes, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const serif = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const caps = Cinzel({
  variable: "--font-caps",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const script = Great_Vibes({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

const urdu = Noto_Nastaliq_Urdu({
  variable: "--font-urdu",
  subsets: ["arabic"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Wedding Invitation",
  description: "You are invited to celebrate with us.",
};

export const viewport: Viewport = {
  themeColor: "#050403",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${caps.variable} ${script.variable} ${urdu.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
