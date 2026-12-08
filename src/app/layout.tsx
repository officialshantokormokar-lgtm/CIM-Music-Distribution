import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CIM Music Distribution | Your Song, Our Distribution',
  description:
    'A professional music distribution and artist management platform for independent artists.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
