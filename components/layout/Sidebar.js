'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useUnsavedChanges } from '@/lib/hooks/useUnsavedChanges';
import styles from './Sidebar.module.css';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { path: '/', icon: '🏠', label: 'Dashboard' },
      { path: '/analytics', icon: '📊', label: 'Analytics' },
      { path: '/goals', icon: '🎯', label: 'Goals' },
    ],
  },
  {
    label: 'Trackers',
    items: [
      { path: '/fitness', icon: '💪', label: 'Fitness' },
      { path: '/nofap', icon: '🧠', label: 'No Fap' },
      { path: '/diet', icon: '🍽️', label: 'Diet' },
      { path: '/gmat', icon: '📚', label: 'GMAT' },
    ],
  },
  {
    label: 'System',
    items: [
      { path: '/settings', icon: '⚙️', label: 'Settings' },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { confirmNavigation } = useUnsavedChanges();

  const isActive = (path) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  const handleNav = (e, path) => {
    e.preventDefault();
    if (confirmNavigation()) {
      router.push(path);
    }
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>⚡</span>
        <span className={styles.logoText}>Tracker</span>
      </div>

      <nav className={styles.nav}>
        {navGroups.map(group => (
          <div key={group.label} className={styles.group}>
            <span className={styles.groupLabel}>{group.label}</span>
            {group.items.map(item => (
              <a
                key={item.path}
                href={item.path}
                className={`${styles.navItem} ${isActive(item.path) ? styles.active : ''}`}
                onClick={(e) => handleNav(e, item.path)}
              >
                <span className={styles.icon}>{item.icon}</span>
                <span className={styles.label}>{item.label}</span>
              </a>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
