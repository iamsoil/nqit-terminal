import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { FloatingWaitlistButton } from "@/components/common/FloatingWaitlistButton";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "NQIT",
  description: "NQIT Terminal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("dark", ibmPlexSans.variable, ibmPlexMono.variable)}>
      <body className="bg-[#0a0a0f] text-white antialiased font-sans">
        <WorkspaceProvider>
          {children}
          <FloatingWaitlistButton />
        </WorkspaceProvider>
      </body>
    </html>
  );
}
