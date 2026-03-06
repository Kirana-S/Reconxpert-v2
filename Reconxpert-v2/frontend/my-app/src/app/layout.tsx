import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Reconciliation App",
  description: "A modern reconciliation web app for comparing company ledgers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 sticky top-0 z-50 shadow-md">
          <nav className="container mx-auto flex justify-between items-center">
            <a href="/" className="flex items-center gap-2">
              <span className="text-2xl">📊</span>
              <h1 className="text-lg font-bold">Reconciliation App</h1>
            </a>
            <ul className="flex gap-6">
              <li>
                <a href="/" className="hover:text-blue-200 transition">
                  Home
                </a>
              </li>
              <li>
                <a href="/upload" className="hover:text-blue-200 transition">
                  Upload
                </a>
              </li>
              <li>
                <a href="/results" className="hover:text-blue-200 transition">
                  Results
                </a>
              </li>
              <li>
                <a href="/insights" className="hover:text-blue-200 transition">
                  Insights
                </a>
              </li>
              <li>
                <a href="/reference-check" className="hover:text-blue-200 transition">
                  Reference Check
                </a>
              </li>
            </ul>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="bg-gray-800 text-gray-400 py-8">
          <div className="container mx-auto px-4">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <div className="flex items-center gap-2 mb-4 md:mb-0">
                <span className="text-xl">📊</span>
                <span className="font-semibold text-white">Reconciliation App</span>
              </div>
              <div className="text-sm text-center md:text-right">
                <p>&copy; {new Date().getFullYear()} Reconciliation App. All rights reserved.</p>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
