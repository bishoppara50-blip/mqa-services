import type { Metadata } from "next";
import { Inter, Libre_Baskerville } from "next/font/google";
import BackToTopButton from "@/components/BackToTopButton";
import SiteVisitTracker from "@/components/SiteVisitTracker";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });
const serif = Libre_Baskerville({ variable: "--font-serif", weight: ["400", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mary Queen of Angels' Parish, Akure",
  description: "Parish news, Mass schedules, clergy, events and resources",
  export const metadata: Metadata = {
  title: "Mary Queen of Angels' Parish, Akure",
  description: "Official website ... Akure, Nigeria.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "MQA Akure",
    statusBarStyle: "default",
  },
};


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${serif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          {children}
          <SiteVisitTracker />
          <BackToTopButton />
        </ThemeProvider>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js'); }); }",
          }}
        />
      </body>
    </html>
  );
}
