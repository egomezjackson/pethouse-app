import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FeedbackButton } from "@/components/FeedbackButton";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Pet House · Team",
  description: "Pet House grooming jobs and team availability",
  appleWebApp: { capable: true, title: "Pet House", statusBarStyle: "default" },
  icons: { apple: "/icon-180.png" },
};

export const viewport: Viewport = { themeColor: "#0088ff", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh pb-20 font-sans antialiased">
        {children}
        <FeedbackButton signedIn={!!user} />
      </body>
    </html>
  );
}
