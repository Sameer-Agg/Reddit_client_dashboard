import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "RedditOps | Aged Reddit Posts & Comments Agency",
  description:
    "Custom Reddit posts ($49) and comments ($39) published manually from aged 5–11-year-old Reddit profiles. Fixed pricing, 24h turnaround, transparent disclosures.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} light h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("color-scheme");var d=t==="dark";var r=document.documentElement;r.classList.toggle("light",!d);r.classList.toggle("dark",d);r.dataset.theme=d?"dark":"light";var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute("content",d?"dark":"light");}catch(e){}`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="flex min-h-full flex-col bg-background text-foreground"
      >
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
