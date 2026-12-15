import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ahmedabad Clinic Chain — Admin Back-office",
  description: "Accessible multi-specialty clinic back-office for patient records, bulk actions, and audit history.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased selection:bg-teal-700 selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-teal-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-amber-300"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
