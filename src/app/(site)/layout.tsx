import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { EasterEggs } from "@/components/shared/EasterEggs";
import { CustomCursor } from "@/components/shared/CustomCursor";
import { GlobalMusicWidget } from "@/components/shared/GlobalMusicWidget";
import { Preloader } from "@/components/shared/Preloader";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MusicPlayerProvider } from "@/lib/musicPlayer";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Muhammad Satriadji Mukti — Fullstack Developer",
  description:
    "Portofolio Muhammad Satriadji Mukti, Fullstack Developer & Ketua Himpunan Mahasiswa Institut Teknologi Indonesia (ITI).",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

// Runs before first paint: a visitor who already saw the intro in this tab session skips it.
const PRELOADER_SCRIPT = `try{if(sessionStorage.getItem("sm-intro"))document.documentElement.dataset.preloaded="1";else sessionStorage.setItem("sm-intro","1")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // the intro script below may set data-preloaded before hydration
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <script dangerouslySetInnerHTML={{ __html: PRELOADER_SCRIPT }} />
        <MusicPlayerProvider>
          <Preloader />
          <CustomCursor />
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <GlobalMusicWidget />
          <EasterEggs />
        </MusicPlayerProvider>
      </body>
    </html>
  );
}
