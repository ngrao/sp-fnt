import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ToastProvider from "@/shared/components/ToastProvider";
import QueryProvider from "@/shared/providers/QueryProvider";
import GoogleMapsProvider from "@/shared/providers/GoogleMapsProvider";
import { Inter } from "next/font/google";
import PwaInstallButton from "@/shared/components/PWAInstallButton";
import { ServiceWorkerRegister } from "./sw-register";
import ManifestLink from "./ManifestLink";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: "SamePage",
  description: "SamePage PWA",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <ManifestLink />
      <body className={`${geistSans.variable} ${geistMono.variable} font-inter antialiased`}>
        <ServiceWorkerRegister />
        <QueryProvider>
          <GoogleMapsProvider>
            {children}
          </GoogleMapsProvider>
        </QueryProvider>
        {/* <PwaInstallButton /> */}
        <ToastProvider />
      </body>
    </html>
  );
}
