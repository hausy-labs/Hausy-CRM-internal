import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { CRMProvider } from "@/lib/crm-store";
import "./globals.css";

const inter = localFont({
  src: "./fonts/Inter.ttf",
  variable: "--font-inter",
  display: "swap",
});

const nasi = localFont({
  src: "./fonts/Nasi.otf",
  variable: "--font-nasi",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hausy Lead Tracker — House of AI Systems",
  description:
    "Internal Sales & Lead Management Application for Hausy System Technologies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${nasi.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <CRMProvider>
            {children}
          </CRMProvider>
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              className: "font-sans text-sm",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
