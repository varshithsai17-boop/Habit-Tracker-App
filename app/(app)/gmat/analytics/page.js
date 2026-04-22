'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, subDays } from '@/lib/utils/dates';
import Link from 'next/link';
import styles from '../../analytics.module.css';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const PERIODS = [
  { label: '7d',  days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: 'All', days: 3650 },
];
const COLORS = ['#FF9500', '#5B5FEF', '#34C759', '#FF3B30', '#AF52DE', '#007AFF', '#00C7BE', '#FF2D55'];

export default function GmatAnalyticsPage() {
  const supabase = createClient();
  const [period, setPeriod] = useState(30);
  const [entries, setEntries] = useState([]);
  const [catData, setCatData] = useState([]);
  const [categoryNames, setCategoryNames] = useState([]);
  const [stackedChartData, setStackedChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(period); }, [period]);

  const loadData = async (p) => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const start = formatDate(subDays(new Date(), p));
    const end   = formatDate(new Date());

    const { data: ent } = await supabase.from('gmat_entries')
      .select('id, date, hours_studied')
      .eq('user_id', user.id).gte('date', start).lte('date', end).order('date');

    const entryIds = (ent || []).map(e => e.id);
    let cats = [];
    if (entryIds.length > 0) {
      const { data: c } = await supabase.from('gmat_entry_categories')
        .select('entry_id, hours, gmat_categories(name)').in('entry_id', entryIds);
      cats = c || [];
    }

    // Category totals for pie chart
    const cMap = {};
    cats.forEach(c => {
      const name = c.gmat_categories?.name || 'Other';
      cMap[name] = (cMap[name] || 0) + Number(c.hours);
    });
    setCatData(
      Object.entries(cMap)
        .map(([name, value]) => ({ name, value: Math.round(value * 10) / 10 }))
        .sort((a, b) => b.value - a.value)
    );

    // Per-day stacked data
    const allCatNames = [...new Set(cats.map(c => c.gmat_categories?.name || 'Other'))];
    setCategoryNames(allCatNames);

    const catsByEntry = {};
    cats.forEach(c => {
      const name = c.gmat_categories?.name || 'Other';
      if (!catsByEntry[c.entry_id]) catsByEntry[c.entry_id] = {};
      catsByEntry[c.entry_id][name] = Math.round(((catsByEntry[c.entry_id][name] || 0) + Number(c.hours)) * 10) / 10;
    });

    setStackedChartData(
      (ent || []).map(e => ({
        date: e.date.slice(5),
        ...(catsByEntry[e.id] || {}),
      }))
    );

    setEntries(ent || []);
    setLoading(false);
  };

  const totalEntries = entries.length;
  const totalHours   = entries.reduce((s, e) => s + Number(e.hours_studied), 0);
  const avgHours     = totalEntries ? (totalHours / totalEntries).toFixed(1) : 0;
  const consistency  = period > 0
    ? Math.round((totalEntries / Math.min(period, Math.ceil((Date.now() - new Date(entries[0]?.date || Date.now()).getTime()) / 86400000) + 1)) * 100)
    : 0;

  const calcStreaks = () => {
    if (!entries.length) return { current: 0, best: 0 };
    const dates = new Set(entries.map(e => e.date));
    let current = 0, best = 0, streak = 0;
    for (let i = 0; i <= period; i++) {
      const d = formatDate(subDays(new Date(), i));
      if (dates.has(d)) { streak++; best = Math.max(best, streak); }
      else { if (i === 0) { streak = 0; continue; } if (current === 0) current = streak; streak = 0; }
    }
    if (current === 0) current = streak;
    return { current, best: Math.max(best, streak) };
  };
  const streaks = calcStreaks();

  const weeklyData = () => {
    const weeks = {};
    entries.forEach(e => {
      const d = new Date(e.date);
      const ws = new Date(d); ws.setDate(d.getDate() - d.getDay());
      const key = formatDate(ws);
      weeks[key] = (weeks[key] || 0) + Number(e.hours_studied);
    });
    return Object.entries(weeks)
      .map(([week, hours]) => ({ week: week.slice(5), hours: Math.round(hours * 10) / 10 }))
      .slice(-12);
  };

  const topDays = [...entries].sort((a, b) => Number(b.hours_studied) - Number(a.hours_studied)).slice(0, 5);

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/gmat" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">GMAT Analytics</h1>
      </div>

      <div className={styles.periodSelector}>
        {PERIODS.map(p => (
          <button key={p.days}
            className={`${styles.periodBtn} ${period === p.days ? styles.periodBtnActive : ''}`}
            onClick={() => setPeriod(p.days)}>{p.label}</button>
        ))}
      </div>

      {/* Stat cards */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}><div className={styles.statValue}>{totalHours.toFixed(1)}h</div><div className={styles.statLabel}>Total Hours</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgHours}h</div><div className={styles.statLabel}>Avg/Day</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{totalEntries}</div><div className={styles.statLabel}>Days Studied</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{Math.min(consistency, 100)}%</div><div className={styles.statLabel}>Consistency</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{streaks.current}</div><div className={styles.statLabel}>Current Streak</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{streaks.best}</div><div className={styles.statLabel}>Best Streak</div></div>
      </div>

      {/* Daily hours — stacked bar by category */}
      {stackedChartData.length > 0 && categoryNames.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Daily Study Hours by Category</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stackedChartData} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                {categoryNames.map((cat, i) => (
                  <Bar
                    key={cat}
                    dataKey={cat}
                    stackId="a"
                    fill={COLORS[i % COLORS.length]}
                    radius={i === categoryNames.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Category breakdown donut */}
      {catData.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Category Breakdown</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={catData} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Weekly volume */}
      {weeklyData().length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Weekly Study Volume</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData()} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="hours" fill="#5B5FEF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Top study days */}
      {topDays.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Top Study Days</div>
          {topDays.map((d, i) => (
            <div key={i} className={styles.comboRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                  background: i === 0 ? '#FF9500' : i === 1 ? '#8E8E93' : i === 2 ? '#AF52DE' : 'var(--fill)',
                  color: i < 3 ? '#fff' : 'var(--label-secondary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700,
                }}>{i + 1}</span>
                <span style={{ fontSize: 'var(--font-size-subhead)' }}>{d.date}</span>
              </div>
              <span style={{ fontWeight: 700 }}>{Number(d.hours_studied).toFixed(1)}h</span>
            </div>
          ))}
        </div>
      )}

      {entries.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <p className="empty-state-text">No GMAT data for this period.</p>
        </div>
      )}
    </div>
  );
}
