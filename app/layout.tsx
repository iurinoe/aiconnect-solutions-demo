import '@tensorpass/aiconnect-react/styles.css';
import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'AI Connect Go-Live Kit',
  description: 'A pre-sales assistant on AI Connect, with a simulated wallet for testing every state.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
