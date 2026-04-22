'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useUnsavedChanges } from '@/lib/hooks/useUnsavedChanges';
import styles from './BottomNav.module.css';

// Single consistent icon per tab — shape never changes, only color via CSS

function HomeIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 3 L22 11 L20 11 L20 20 Q20 21 19 21 L15 21 L15 15 Q15 14 14 14 L10 14 Q9 14 9 15 L9 21 L5 21 Q4 21 4 20 L4 11 L2 11 Z" />
    </svg>
  );
}

function FitnessIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="1.5" y="9.5" width="3.5" height="5" rx="1.25" />
      <rect x="19"   y="9.5" width="3.5" height="5" rx="1.25" />
      <rect x="4.75" y="7.5" width="3.5" height="9"  rx="1" />
      <rect x="15.75" y="7.5" width="3.5" height="9" rx="1" />
      <rect x="8"    y="11"  width="8"   height="2"  rx="1" />
    </svg>
  );
}

function DietIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      {/* Fork — 3 tines + handle */}
      <rect x="5"    y="3" width="1.1" height="5.5" rx="0.55" />
      <rect x="7.2"  y="3" width="1.1" height="5.5" rx="0.55" />
      <rect x="9.4"  y="3" width="1.1" height="5.5" rx="0.55" />
      <rect x="6.7"  y="8" width="2.1" height="13"  rx="1.05" />
      {/* Knife — tapered blade + handle */}
      <path d="M16.8 3c-1.4 1.3-2.3 3.5-2.3 5.8V9.2h3.8V3.5a.5.5 0 0 0-.5-.5h-1z" />
      <rect x="14.5" y="9.2" width="3.8" height="11.8" rx="1" />
    </svg>
  );
}

function NoFapIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {/* Outer brain shape — side profile */}
      <path d="M7.5 19C6.2 18.6 5.2 17.5 5 16.2 3.8 15.7 3 14.5 3 13.2c0-.8.3-1.5.8-2C3.3 10.7 3 9.9 3 9c0-2 1.5-3.6 3.4-3.9C7 3.9 8.3 3 9.8 3c.8 0 1.5.2 2.1.6C12.5 3.2 13.2 3 14 3c1.9 0 3.5 1.3 3.9 3C19.2 6.5 20 7.8 20 9.3c0 1-.4 1.9-1 2.6.6.7 1 1.6 1 2.5 0 1.9-1.4 3.5-3.3 3.8C16 19.3 14.6 20 13 20c-.6 0-1.1-.1-1.6-.3-.5.2-1 .3-1.6.3-.8 0-1.6-.2-2.3-.7"/>
      {/* Gyri (cortical folds) */}
      <path d="M7 9.5c.8-1 2-1.3 3.1-.8"/>
      <path d="M10.8 7.8c.7-1 1.9-1.4 3-.9"/>
      <path d="M6.5 13.8c.7.8 1.8 1 2.8.6"/>
      <path d="M10 12.8c.8 1 2.1 1.3 3.1.7"/>
      <path d="M8.5 17c.6.5 1.5.7 2.2.3"/>
      {/* Brain stem */}
      <line x1="9.5" y1="20" x2="9.5" y2="22.5"/>
      <line x1="11.2" y1="20" x2="11.2" y2="22.5"/>
    </svg>
  );
}

function GmatIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 19.5v-15Zm2.5-1C5.67 3.5 5 4.17 5 5v12h14V3.5H6.5ZM5 18.5V19A1.5 1.5 0 0 0 6.5 20.5H19V18H6.5A1.5 1.5 0 0 0 5 18.5Z" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5"  cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="19" cy="12" r="1.75" />
    </svg>
  );
}

const navItems = [
  { path: '/',        Icon: HomeIcon,    label: 'Home' },
  { path: '/fitness', Icon: FitnessIcon, label: 'Fitness' },
  { path: '/diet',    Icon: DietIcon,    label: 'Diet' },
  { path: '/nofap',   Icon: NoFapIcon,   label: 'No Fap' },
  { path: '/gmat',    Icon: GmatIcon,    label: 'GMAT' },
  { path: '/more',    Icon: MoreIcon,    label: 'More' },
];

export default function BottomNav() {
  const pathname = usePathname();
  const router   = useRouter();
  const { confirmNavigation } = useUnsavedChanges();

  const isActive = (path) => {
    if (path === '/') return pathname === '/';
    if (path === '/more') {
      return ['/more', '/analytics', '/goals', '/settings'].some(p => pathname.startsWith(p));
    }
    return pathname.startsWith(path);
  };

  const handleNav = (e, path) => {
    e.preventDefault();
    if (confirmNavigation()) router.push(path);
  };

  return (
    <nav className={styles.nav} role="tablist">
      {navItems.map(({ path, Icon: NavIcon, label }) => (
        <a
          key={path}
          href={path}
          role="tab"
          aria-selected={isActive(path)}
          aria-label={label}
          className={`${styles.navItem} ${isActive(path) ? styles.active : ''}`}
          onClick={(e) => handleNav(e, path)}
        >
          <span className={styles.iconWrap}>
            <NavIcon />
          </span>
          <span className={styles.label}>{label}</span>
        </a>
      ))}
    </nav>
  );
}
