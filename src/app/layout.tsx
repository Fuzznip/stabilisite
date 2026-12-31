import type { Metadata } from "next";
import { Lato } from "next/font/google";
import "./globals.css";
import NavBar from "./_components/NavBar";
import { ThemeProvider } from "./_components/ThemeProvider";
import { ThemedBackground } from "./_components/ThemedBackground";
import { Toaster } from "sonner";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { viewAsChoices, viewAsEnabled, viewAsUserId } from "@/lib/dev/viewAs";
import { ViewAsSwitcher } from "./_components/ViewAsSwitcher";

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"], // adjust weights as needed
  display: "swap",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Stability",
  description: "The webpage for all things Stability OSRS",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="w-full h-full" suppressHydrationWarning>
      <body
        className={`${lato.className} antialiased relative bg-background w-full h-full`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ThemedBackground />
          <NavBar />
          <main className="flex flex-col w-full min-w-0 px-3 sm:px-4 lg:px-0 lg:max-w-10/12 mx-auto mt-4 gap-12 pb-[calc(var(--tab-bar)+1rem)] md:pb-0">
            {children}
          </main>
          <Toaster
            richColors
            offset={{ bottom: "calc(var(--tab-bar) + 24px)" }}
            mobileOffset={{ bottom: "calc(var(--tab-bar) + 0.5rem)" }}
          />
          {viewAsEnabled() && (
            <ViewAsSwitcher choices={viewAsChoices()} current={await viewAsUserId()} />
          )}
          <Analytics />
          <SpeedInsights />
        </ThemeProvider>
      </body>
    </html>
  );
}
