import NextTopLoader from 'nextjs-toploader';

import './globals.css';

export const metadata = { title: 'Admin' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <NextTopLoader showSpinner={false} />
        {children}
      </body>
    </html>
  );
}
