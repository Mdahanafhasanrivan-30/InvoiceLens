import './globals.css';
import { Inter } from 'next/font/google';
import Nav from '@/components/Nav';
import Providers from './providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata = {
  title: 'InvoiceLens: AI invoice extraction, validation and search intelligence system',
  description: 'Upload invoices as PDF, scans or spreadsheets. AI extracts the fields, rules validate them, and every document is searchable.',
};

// The root layout is a server component: it only renders the frame. The pages inside are
// client components because they are interactive and poll for live data.
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>
          <Nav />
          <main>{children}</main>
          <footer className="footer">
            <div className="footer-inner">
              <span>InvoiceLens &middot; FastAPI, Celery, PostgreSQL + pgvector, Gemini, Next.js</span>
              <span>Built by Md. Ahanaf Hasan Rivan</span>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
