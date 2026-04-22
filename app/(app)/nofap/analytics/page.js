'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, subDays } from '@/lib/utils/dates';
import Link from 'next/link';
import styles from '../../analytics.module.css';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const PERIODS = [
  { label: '7d',  days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: 'All', days: 3650 },
];

const PIE_COLORS = { Clean: '#34C759', Relapse: '#FF3B30' };

export default function NofapAnalyticsPage() {
  const supabase = createClient();
  const [period, setPeriod] = useState(30);
  const [entries, setEntries] = useState([]);
  const [tagData, setTagData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(period); }, [period]);

  const loadData = async (p) => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const start = formatDate(subDays(new Date(), p));
    const end   = formatDate(new Date());

    const { data: ent } = await supabase.from('nofap_entries')
      .select('id, date, count')
      .eq('user_id', user.id).gte('date', start).lte('date', end).order('date');

    const entryIds = (ent || []).map(e => e.id);
    if (entryIds.length > 0) {
      const { data: t } = await supabase.from('nofap_entry_tags')
        .select('entry_id, tags(name)').in('entry_id', entryIds);
      const tMap = {};
      (t || []).forEach(tag => {
        const entry = (ent || []).find(e => e.id === tag.entry_id);
        const name = tag.tags?.name || 'Unknown';
        if (!tMap[name]) tMap[name] = { name, clean: 0, relapse: 0 };
        if (entry?.count === 0) tMap[name].clean++; else tMap[name].relapse++;
      });
      setTagData(Object.values(tMap));
    }

    setEntries(ent || []);
    setLoading(false);
  };

  const totalEntries = entries.length;
  const cleanDays    = entries.filter(e => e.count === 0).length;
  const totalCount   = entries.reduce((s, e) => s + e.count, 0);
  const avgCount     = totalEntries ? (totalCount / totalEntries).toFixed(1) : 0;
  const cleanPct     = totalEntries ? Math.round((cleanDays / totalEntries) * 100) : 0;

  const calcStreaks = () => {
    if (!entries.length) return { current: 0, best: 0 };
    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    let current = 0, best = 0, streak = 0;
    for (const e of sorted) {
      if (e.count === 0) { streak++; best = Math.max(best, streak); }
      else { if (current === 0) current = streak; streak = 0; }
    }
    if (current === 0) current = streak;
    return { current, best: Math.max(best, streak) };
  };
  const streaks = calcStreaks();

  // Daily count + 7-day rolling trend
  const chartDataWithTrend = entries.map((e, i) => {
    const base = entries.slice(Math.max(0, i - 6), i + 1);
    const trend = parseFloat((base.reduce((s, b) => s + b.count, 0) / base.length).toFixed(2));
    return { date: e.date.slice(5), count: e.count, trend };
  });

  // Weekly avg trend (existing)
  const weeklyTrend = () => {
    const weeks = {};
    entries.forEach(e => {
      const d = new Date(e.date);
      const ws = new Date(d); ws.setDate(d.getDate() - d.getDay());
      const key = formatDate(ws);
      if (!weeks[key]) weeks[key] = { total: 0, days: 0 };
      weeks[key].total += e.count; weeks[key].days++;
    });
    return Object.entries(weeks).map(([week, v]) => ({
      week: week.slice(5), avg: Number((v.total / v.days).toFixed(2)),
    }));
  };

  // Pie data — keep both even when zero so colors stay consistent
  const pieData = [
    { name: 'Clean',   value: cleanDays },
    { name: 'Relapse', value: totalEntries - cleanDays },
  ].filter(d => d.value > 0);

  // Weekday urge frequency (Mon–Sun)
  const weekdayData = () => {
    const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const counts = Array(7).fill(0);
    const occ    = Array(7).fill(0);
    entries.forEach(e => {
      const dow = new Date(e.date + 'T00:00:00').getDay();
      counts[dow] += e.count;
      occ[dow]++;
    });
    // Reorder Mon-Sun
    return [1,2,3,4,5,6,0].map(dow => ({
      day: DAY_NAMES[dow],
      avg: occ[dow] ? parseFloat((counts[dow] / occ[dow]).toFixed(2)) : 0,
    }));
  };

  // Calendar heatmap: last min(period,42) days, Mon-aligned
  const buildCalendar = () => {
    const cap = Math.min(period, 42);
    const entryMap = {};
    entries.forEach(e => { entryMap[e.date] = e.count; });

    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (cap - 1));

    const isoDow = (startDate.getDay() + 6) % 7; // 0=Mon
    const cells = Array(isoDow).fill(null);

    for (let i = cap - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = formatDate(d);
      const count   = entryMap[dateStr];
      cells.push({ dateStr, label: d.getDate(), count: count ?? -1 });
    }
    return cells;
  };

  const cellColor = (cell) => {
    if (!cell || cell.count === -1) return 'var(--fill-tertiary)'; // no entry
    if (cell.count === 0) return '#34C759';
    if (cell.count === 1) return '#FF9500';
    if (cell.count === 2) return '#FF3B30';
    return '#CC0000';
  };
  const cellTextColor = (cell) => {
    if (!cell || cell.count === -1) return 'var(--label-tertiary)';
    return '#fff';
  };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  const calendarCells = buildCalendar();

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/nofap" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">NoFap Analytics</h1>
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
        <div className={styles.statCard}><div className={styles.statValue} style={{ color: '#34C759' }}>{cleanDays}</div><div className={styles.statLabel}>Clean Days</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{totalCount}</div><div className={styles.statLabel}>Total Count</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgCount}</div><div className={styles.statLabel}>Avg/Day</div></div>
        <div className={styles.statCard}><div className={styles.statValue} style={{ color: cleanPct >= 80 ? '#34C759' : cleanPct >= 50 ? '#FF9500' : '#FF3B30' }}>{cleanPct}%</div><div className={styles.statLabel}>Clean Rate</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{streaks.current}</div><div className={styles.statLabel}>Current Streak</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{streaks.best}</div><div className={styles.statLabel}>Best Streak</div></div>
      </div>

      {/* Daily count line + 7-day trend */}
      {chartDataWithTrend.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Daily Count</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartDataWithTrend} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="count" stroke="#AF52DE" strokeWidth={2} dot={{ r: 2 }} name="Daily Count" />
                <Line type="monotone" dataKey="trend" stroke="#FF3B30" strokeWidth={2} dot={false} strokeDasharray="5 3" name="7-day avg" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Clean vs Relapse donut — name-keyed colors so order never flips */}
      {pieData.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Clean vs Relapse</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={PIE_COLORS[entry.name] || '#8E8E93'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Weekly avg trend */}
      {weeklyTrend().length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Weekly Avg Trend</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyTrend()} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="avg" stroke="#AF52DE" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Calendar heatmap */}
      {calendarCells.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Calendar</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
            {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 9, color: 'var(--label-tertiary)' }}>{d}</div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {calendarCells.map((cell, i) => (
              <div key={i} style={{
                aspectRatio: '1', borderRadius: 4,
                background: !cell ? 'transparent' : cellColor(cell),
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 9, color: !cell ? 'transparent' : cellTextColor(cell),
              }}>
                {cell?.label}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
            {[['#34C759','Clean'], ['#FF9500','1 urge'], ['#FF3B30','2 urges'], ['#CC0000','3+'], ['var(--fill-tertiary)','No entry']].map(([color, label]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: color, border: '0.5px solid var(--separator)' }} />
                <span style={{ fontSize: 10, color: 'var(--label-secondary)' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Urge frequency by day of week */}
      {weekdayData().some(d => d.avg > 0) && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Urge Frequency by Weekday</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayData()} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => [`${v}`, 'Avg urges']} />
                <Bar dataKey="avg" radius={[4, 4, 0, 0]}>
                  {weekdayData().map((entry, i) => (
                    <Cell key={i} fill={
                      entry.avg === 0 ? '#34C759'
                      : entry.avg < 1 ? '#FF9500'
                      : '#FF3B30'
                    } />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {entries.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <p className="empty-state-text">No data for this period.</p>
        </div>
      )}
    </div>
  );
}
