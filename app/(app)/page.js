'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TRACKER_CONFIG } from '@/lib/constants';
import { formatDate, formatDisplayDate, formatDayName, formatDayNumber, getWeekDays } from '@/lib/utils/dates';
import { Icon } from '@/components/ui/Icons';
import Link from 'next/link';
import styles from './dashboard.module.css';

// Time-based greeting — clean iOS style, no emoji
function getGreeting() {
  const h = new Date().getHours();
  if (h < 5)  return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

// iOS Activity-style concentric rings — 4 rings, one per tracker
function ActivityRings({ status }) {
  const rings = [
    { key: 'fitness', color: '#007AFF', r: 43, circ: 270.2 },
    { key: 'nofap',   color: '#AF52DE', r: 33, circ: 207.3 },
    { key: 'diet',    color: '#34C759', r: 23, circ: 144.5 },
    { key: 'gmat',    color: '#FF9500', r: 13, circ: 81.7  },
  ];

  const done = Object.values(status).filter(Boolean).length;

  return (
    <div className={styles.ringsWrap}>
      {/* "X of 4" label ABOVE / beside the ring, outside the SVG */}
      <svg
        viewBox="0 0 120 120"
        className={styles.ringsSvg}
        style={{ transform: 'rotate(-90deg)' }}
        aria-label={`${done} of 4 habits completed`}
      >
        {rings.map(ring => {
          const hex = ring.color.slice(1).match(/.{2}/g);
          const [r, g, b] = hex.map(x => parseInt(x, 16));
          return (
            <g key={ring.key}>
              <circle
                cx="60" cy="60" r={ring.r}
                fill="none"
                stroke={`rgba(${r},${g},${b},0.15)`}
                strokeWidth="6.5"
              />
              {status[ring.key] && (
                <circle
                  cx="60" cy="60" r={ring.r}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth="6.5"
                  strokeDasharray={`${ring.circ} ${ring.circ}`}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Count label BELOW the ring */}
      <div className={styles.ringsLabel}>
        <span className={styles.ringsDoneNum}>{done}</span>
        <span className={styles.ringsDoneSub}> of 4</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [todayStatus, setTodayStatus] = useState({
    fitness: false,
    nofap:   false,
    diet:    false,
    gmat:    false,
  });
  const [points, setPoints]           = useState({ today: 0, week: 0 });
  const [streak, setStreak]           = useState(0);
  const [loading, setLoading]         = useState(true);
  const [activeGoals, setActiveGoals] = useState([]);
  const [weekCompletion, setWeekCompletion] = useState({});

  const supabase = createClient();
  const today    = formatDate(new Date());
  const weekDays = getWeekDays(new Date());

  useEffect(() => { loadDashboard(); }, []);

  const loadDashboard = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [fitness, nofap, diet, gmat] = await Promise.all([
        supabase.from('fitness_entries').select('id').eq('user_id', user.id).eq('date', today).maybeSingle(),
        supabase.from('nofap_entries').select('id').eq('user_id', user.id).eq('date', today).maybeSingle(),
        supabase.from('diet_entries').select('id').eq('user_id', user.id).eq('date', today).maybeSingle(),
        supabase.from('gmat_entries').select('id').eq('user_id', user.id).eq('date', today).maybeSingle(),
      ]);

      setTodayStatus({
        fitness: !!fitness.data,
        nofap:   !!nofap.data,
        diet:    !!diet.data,
        gmat:    !!gmat.data,
      });

      const startOfWeek = formatDate(weekDays[0]);
      const [{ data: weekPts }, { data: todayPts }] = await Promise.all([
        supabase.from('points_ledger').select('points').eq('user_id', user.id).gte('date', startOfWeek).lte('date', today),
        supabase.from('points_ledger').select('points').eq('user_id', user.id).eq('date', today),
      ]);

      setPoints({
        today: todayPts?.reduce((s, p) => s + p.points, 0) || 0,
        week:  weekPts?.reduce((s, p) => s + p.points, 0) || 0,
      });

      const { data: goals } = await supabase
        .from('goals').select('*')
        .eq('user_id', user.id).eq('status', 'active')
        .order('end_date', { ascending: true }).limit(3);
      setActiveGoals(goals || []);

      // Fetch week completion counts (one batch query per table)
      const weekStart = formatDate(weekDays[0]);
      const weekEnd   = formatDate(weekDays[weekDays.length - 1]);
      const [{ data: wFit }, { data: wNof }, { data: wDiet }, { data: wGmat }] = await Promise.all([
        supabase.from('fitness_entries').select('date').eq('user_id', user.id).gte('date', weekStart).lte('date', weekEnd),
        supabase.from('nofap_entries').select('date').eq('user_id', user.id).gte('date', weekStart).lte('date', weekEnd),
        supabase.from('diet_entries').select('date').eq('user_id', user.id).gte('date', weekStart).lte('date', weekEnd),
        supabase.from('gmat_entries').select('date').eq('user_id', user.id).gte('date', weekStart).lte('date', weekEnd),
      ]);
      const counts = {};
      weekDays.forEach(d => { counts[formatDate(d)] = 0; });
      [wFit, wNof, wDiet, wGmat].forEach(rows => {
        (rows || []).forEach(row => { if (counts[row.date] !== undefined) counts[row.date]++; });
      });
      setWeekCompletion(counts);

      let currentStreak = 0;
      let checkDate = new Date();
      while (currentStreak <= 365) {
        const dateStr = formatDate(checkDate);
        const [f, n, d, g] = await Promise.all([
          supabase.from('fitness_entries').select('id').eq('user_id', user.id).eq('date', dateStr).maybeSingle(),
          supabase.from('nofap_entries').select('id').eq('user_id', user.id).eq('date', dateStr).maybeSingle(),
          supabase.from('diet_entries').select('id').eq('user_id', user.id).eq('date', dateStr).maybeSingle(),
          supabase.from('gmat_entries').select('id').eq('user_id', user.id).eq('date', dateStr).maybeSingle(),
        ]);
        if (f.data && n.data && d.data && g.data) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
      setStreak(currentStreak);

    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const filledCount = Object.values(todayStatus).filter(Boolean).length;
  const allDone     = filledCount === 4;

  if (loading) {
    return (
      <div className="page">
        <div className="loading-center"><div className="spinner" /></div>
      </div>
    );
  }

  return (
    <div className="page">

      {/* ── Large Title Header ── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.greeting}>{getGreeting()}</h1>
          <p className={styles.date}>{formatDisplayDate(new Date())}</p>
        </div>
        <div className={styles.headerBadges}>
          {streak > 0 && (
            <div className={styles.streakBadge}>
              <Icon name="flame.fill" size={13} color="white" />
              <span>{streak}</span>
            </div>
          )}
          <div className={styles.pointsBadge}>
            <Icon name="trophy" size={14} color="var(--ios-orange)" />
            <span>{points.week}</span>
          </div>
        </div>
      </div>

      {/* ── Week Carousel ── */}
      <div className={styles.weekStrip}>
        {weekDays.map(day => {
          const dateKey = formatDate(day);
          const isToday = dateKey === today;
          const count   = weekCompletion[dateKey] ?? 0;
          // Determine background: today=blue, all done past=green, partial=gray
          const bgClass = isToday
            ? styles.weekDayToday
            : count === 4
              ? styles.weekDayFull
              : count >= 1
                ? styles.weekDayPartial
                : '';
          return (
            <div key={day.toISOString()} className={`${styles.weekDay} ${bgClass}`}>
              <span className={styles.weekDayName}>{formatDayName(day)}</span>
              <span className={styles.weekDayNum}>{formatDayNumber(day)}</span>
            </div>
          );
        })}
      </div>

      {/* ── Activity Card ── */}
      <div className={styles.activityCard}>
        <ActivityRings status={todayStatus} />
        <div className={styles.activityInfo}>
          <span className={styles.activityTitle}>
            {allDone ? 'All done!' : `${filledCount} of 4 done`}
          </span>
          <span className={styles.activitySub}>
            {allDone ? 'Perfect day — keep it up.' : 'Keep going, you got this.'}
          </span>
          <div className={styles.ringLegend}>
            {Object.entries(TRACKER_CONFIG).map(([key, cfg]) => (
              <div key={key} className={styles.legendRow}>
                <span
                  className={styles.legendDot}
                  style={{
                    background: todayStatus[key] ? cfg.color : 'var(--fill)',
                  }}
                />
                <span
                  className={styles.legendLabel}
                  style={{ color: todayStatus[key] ? 'var(--label)' : 'var(--label-tertiary)' }}
                >
                  {cfg.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Today's Habits ── */}
      <div className={styles.section}>
        <p className="section-title">Today&apos;s Habits</p>
        <div className={styles.group}>
          {Object.entries(TRACKER_CONFIG).map(([key, config], i, arr) => (
            <Link
              key={key}
              href={config.path}
              className={`${styles.row} ${i < arr.length - 1 ? styles.rowBorder : ''}`}
            >
              <span className={styles.rowIcon} style={{ background: config.iconBg }}>
                <Icon name={config.icon} size={18} color="white" />
              </span>
              <span className={styles.rowLabel}>{config.name}</span>
              <span className={styles.rowRight}>
                {todayStatus[key] ? (
                  <span className={styles.statusDone}>
                    <Icon name="checkmark" size={12} color="var(--ios-green)" strokeWidth={2.5} />
                    Done
                  </span>
                ) : (
                  <span className={styles.statusPending}>Pending</span>
                )}
                <Icon name="chevron.right" size={14} color="var(--gray3)" />
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Points ── */}
      <div className={styles.section}>
        <p className="section-title">Points</p>
        <div className={styles.statsGroup}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{points.today}</span>
            <span className={styles.statLabel}>Today</span>
          </div>
          <span className={styles.statDivider} />
          <div className={styles.statItem}>
            <span className={styles.statValue}>{points.week}</span>
            <span className={styles.statLabel}>This Week</span>
          </div>
        </div>
      </div>

      {/* ── Active Goals ── */}
      {activeGoals.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <p className="section-title" style={{ marginBottom: 0 }}>Goals</p>
            <Link href="/goals" className={styles.seeAll}>See All</Link>
          </div>
          <div className={styles.group}>
            {activeGoals.map((goal, i) => {
              const pct = goal.target_value > 0
                ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
                : 0;
              return (
                <div
                  key={goal.id}
                  className={`${styles.goalRow} ${i < activeGoals.length - 1 ? styles.rowBorder : ''}`}
                >
                  <div className={styles.goalTop}>
                    <span className={styles.goalTitle}>{goal.title}</span>
                    <span className={styles.goalPct}>{pct}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Explore (Quick Access) ── */}
      <div className={styles.section}>
        <p className="section-title">Explore</p>
        <div className={styles.group}>
          {[
            { href: '/analytics',    icon: 'chart.bar', label: 'Analytics',   color: '#007AFF' },
            { href: '/analytics/ai', icon: 'sparkles',  label: 'AI Analysis', color: '#AF52DE' },
            { href: '/goals',        icon: 'target',    label: 'Goals',       color: '#FF9500' },
            { href: '/settings',     icon: 'gearshape', label: 'Settings',    color: '#8E8E93' },
          ].map(({ href, icon, label, color }, i, arr) => (
            <Link
              key={href}
              href={href}
              className={`${styles.row} ${i < arr.length - 1 ? styles.rowBorder : ''}`}
            >
              <span className={styles.rowIcon} style={{ background: color }}>
                <Icon name={icon} size={18} color="white" />
              </span>
              <span className={styles.rowLabel}>{label}</span>
              <span className={styles.rowRight}>
                <Icon name="chevron.right" size={14} color="var(--gray3)" />
              </span>
            </Link>
          ))}
        </div>
      </div>

    </div>
  );
}
