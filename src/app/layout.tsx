import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ARTEMISA Análisis de Actividades y Producción",
  description: "Análisis de Actividades y Producción para la detección de alertas.",
  keywords: ["ARTEMISA", "Análisis", "Actividades", "Producción", "Alertas", "Next.js", "TypeScript", "Tailwind CSS"],
  authors: [{ name: "Z.ai Team" }],
  openGraph: {
    title: "ARTEMISA",
    description: "Análisis de Actividades y Producción",
    url: "https://chat.z.ai",
    siteName: "ARTEMISA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ARTEMISA",
    description: "Análisis de Actividades y Producción",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
