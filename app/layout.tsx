import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/lib/toast-context";
import Toaster from "@/components/Toaster";

export const metadata: Metadata = {
  title: "FeedbackPulse — PM Insight Tool",
  description: "Weekly feedback analysis and PM prioritization tool",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          {children}
          <Toaster />
        </ToastProvider>
      </body>
    </html>
  );
}
