'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/icons';

const LINKS = [
  ['/', 'Upload', 'upload'],
  ['/documents', 'Documents', 'files'],
  ['/search', 'Search', 'search'],
];

export default function Nav() {
  const path = usePathname();
  const active = (href) => (href === '/' ? path === '/' : path.startsWith(href));
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="brand">
          <span className="brand-mark"><Icon name="doc" size={17} /></span>
          <span>CareGuide <span className="brand-sub">DocIntel</span></span>
        </Link>
        <nav className="nav-links">
          {LINKS.map(([href, label, icon]) => (
            <Link key={href} href={href} className={active(href) ? 'active' : ''}>
              <Icon name={icon} size={16} />{label}
            </Link>
          ))}
        </nav>
        <div className="nav-right">
          <a href="https://github.com/Mdahanafhasanrivan-30/careguide-docintel" target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </div>
    </header>
  );
}
