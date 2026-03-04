import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Jasa Cek Turnitin",
  description: "Order cek Turnitin, bayar via DOKU, file disimpan di Supabase.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const dokuEnv = process.env.NEXT_PUBLIC_DOKU_ENV ?? "sandbox";
  const dokuJsSrc =
    dokuEnv === "production"
      ? "https://jokul.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js"
      : "https://sandbox.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js";

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Script src={dokuJsSrc} strategy="afterInteractive" />
        {children}
      </body>
    </html>
  );
}
