import type { Metadata } from 'next';
import { Inter, Space_Mono } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { AuthProvider } from '@/context/AuthContext';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const spaceMono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-space-mono',
});

export const metadata: Metadata = {
  title: 'CarCentric | Forensic Vehicle Verification Platform',
  description: 'Standardized 210-point mechanical due diligence & certified audit reports for pre-owned vehicles.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceMono.variable}`}>
      <body className={`${inter.className} bg-surface font-body-md text-on-surface antialiased flex flex-col min-h-screen`}>
        <AuthProvider>
          <Header />
          <main className="w-full pt-16 sm:pt-20 pb-16 lg:pb-0 bg-surface flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
