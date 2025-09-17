import { Inter, Cairo } from "next/font/google";
import "./globals.css";
import "./preload-fonts.css";  // إضافة ملف CSS لتحسين تحميل الخطوط
import "./fonts/local-fonts.css";  // تحميل الخطوط المحلية
import React from 'react';
import ProvidersClient from './providers-client';

export const dynamic = 'force-dynamic';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: 'swap',
  preload: true,
});

const cairo = Cairo({
  subsets: ["arabic"],
  variable: "--font-cairo",
  display: 'swap',
  preload: true,
});

// AppSidebar component

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className="dark fonts-loading">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, orientation=portrait" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-orientation" content="portrait" />
        <meta name="screen-orientation" content="portrait" />
        
        {/* إضافة preload للخط مباشرة في الرأس */}
      </head>
      <body className={`min-h-screen antialiased ${cairo.variable} ${inter.variable} font-[var(--font-cairo)] bg-background text-foreground`}>
  <ProvidersClient>{children}</ProvidersClient>
      </body>
    </html>
  );
}

