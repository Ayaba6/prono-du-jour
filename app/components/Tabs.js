'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  ['/', 'Coupon', <><path d="M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z" /><path d="M14 7v12" strokeDasharray="2 2" /></>],
  ['/journee', 'Journée', <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>],
  ['/candidats', 'Candidats', <path d="M4 6h16M4 12h16M4 18h10" />],
  ['/bilan', 'Bilan', <path d="M5 20V10M12 20V4M19 20v-7" />],
  ['/methode', 'Méthode', <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>],
];

export default function Tabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Menu">
      {TABS.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>{label}
        </Link>
      ))}
    </nav>
  );
}
