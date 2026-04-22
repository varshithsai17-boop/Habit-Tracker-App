'use client';

import Link from 'next/link';
import styles from './more.module.css';
import { Icon } from '@/components/ui/Icons';

const moreItems = [
  { path: '/nofap',        iconName: 'brain',     iconColor: 'var(--ios-purple)', label: 'No Fap',     desc: 'Track streaks and progress' },
  { path: '/analytics',   iconName: 'chart.bar',  iconColor: 'var(--ios-blue)',   label: 'Analytics',  desc: 'Charts and trends' },
  { path: '/analytics/ai',iconName: 'sparkles',   iconColor: 'var(--ios-orange)', label: 'AI Analysis',desc: 'AI-powered coaching' },
  { path: '/goals',       iconName: 'target',     iconColor: 'var(--ios-red)',    label: 'Goals',      desc: 'Goal setting and tracking' },
  { path: '/settings',    iconName: 'gearshape',  iconColor: 'var(--gray)',       label: 'Settings',   desc: 'Tags, export, reminders' },
];

export default function MorePage() {
  return (
    <div className="page">
      <h1 className={styles.largeTitle}>More</h1>

      <div className={styles.iosGroup}>
        {moreItems.map(item => (
          <Link key={item.path} href={item.path} className={styles.iosRow}>
            <span className={styles.rowIcon}>
              <Icon name={item.iconName} size={22} color={item.iconColor} />
            </span>
            <div className={styles.rowContent}>
              <div>
                <span className={styles.rowLabel}>{item.label}</span>
                <span className={styles.rowDesc}>{item.desc}</span>
              </div>
              <span className={styles.chevron}>›</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
