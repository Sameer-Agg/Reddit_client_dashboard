import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "RedditOps Portal | Agency Client & Delivery Workspace",
  description:
    "Role-based client portal and delivery workspace for Reddit marketing operations.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem("color-scheme");
    var choice = stored === "light" || stored === "dark" ? stored : "system";
    var systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var dark = choice === "dark" || (choice === "system" && systemDark);
    document.documentElement.dataset.theme = choice;
    document.documentElement.classList.toggle("dark", dark);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", dark ? "dark" : "light");
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full bg-background text-foreground flex flex-col"
      >
        {children}
      </body>
    </html>
  );
}
