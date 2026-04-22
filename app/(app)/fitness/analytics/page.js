'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, subDays } from '@/lib/utils/dates';
import Link from 'next/link';
import styles from '../../analytics.module.css';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const PERIODS = [
  { label: '7d',  days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: 'All', days: 3650 },
];
const COLORS = ['#5B5FEF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#007AFF', '#FF2D55', '#00C7BE'];

// Calendar cell colors
const CELL_WORKOUT = '#34C759';
const CELL_REST    = 'rgba(0,122,255,0.35)';
const CELL_EMPTY   = 'var(--fill-tertiary)';

export default function FitnessAnalyticsPage() {
  const supabase = createClient();
  const [period, setPeriod] = useState(30);
  const [entries, setEntries] = useState([]);
  const [workoutData, setWorkoutData] = useState([]);
  const [tagData, setTagData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(period); }, [period]);

  const loadData = async (p) => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const start = formatDate(subDays(new Date(), p));
    const end   = formatDate(new Date());

    const { data: ent } = await supabase.from('fitness_entries')
      .select('id, date, rest_day, remarks')
      .eq('user_id', user.id).gte('date', start).lte('date', end).order('date');

    const entryIds = (ent || []).map(e => e.id);
    let workouts = [], tags = [];
    if (entryIds.length > 0) {
      const { data: w } = await supabase.from('fitness_entry_workouts')
        .select('entry_id, workout_types(name, icon)').in('entry_id', entryIds);
      workouts = w || [];
      const { data: t } = await supabase.from('fitness_entry_tags')
        .select('entry_id, tags(name)').in('entry_id', entryIds);
      tags = t || [];
    }

    setEntries(ent || []);

    const wMap = {};
    workouts.forEach(w => {
      const name = w.workout_types?.name || 'Unknown';
      wMap[name] = (wMap[name] || 0) + 1;
    });
    setWorkoutData(Object.entries(wMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count));

    const tMap = {};
    tags.forEach(t => {
      const name = t.tags?.name || 'Unknown';
      tMap[name] = (tMap[name] || 0) + 1;
    });
    setTagData(Object.entries(tMap).map(([name, value]) => ({ name, value })));

    setLoading(false);
  };

  const totalEntries  = entries.length;
  const workoutDays   = entries.filter(e => !e.rest_day).length;
  const restDays      = entries.filter(e =>  e.rest_day).length;
  const weeksInPeriod = Math.max(1, Math.ceil(period / 7));
  const avgPerWeek    = (workoutDays / weeksInPeriod).toFixed(1);
  const consistency   = period > 0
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

  const weeklyVolume = () => {
    const weeks = {};
    entries.forEach(e => {
      const d = new Date(e.date);
      const ws = new Date(d); ws.setDate(d.getDate() - d.getDay());
      const key = formatDate(ws);
      weeks[key] = (weeks[key] || 0) + 1;
    });
    return Object.entries(weeks).map(([week, count]) => ({ week: week.slice(5), count })).slice(-12);
  };

  // Monthly session comparison (last 3 months)
  const monthlyData = () => {
    const months = {};
    entries.forEach(e => {
      const key = e.date.slice(0, 7);
      if (!months[key]) {
        months[key] = {
          month: new Date(e.date + 'T00:00:00').toLocaleString('default', { month: 'short' }),
          sessions: 0, rest: 0,
        };
      }
      if (e.rest_day) months[key].rest++; else months[key].sessions++;
    });
    return Object.values(months).slice(-3);
  };

  // Calendar heatmap: last min(period, 42) days, aligned to Monday
  const buildCalendar = () => {
    const cap = Math.min(period, 42);
    const entryMap = {};
    entries.forEach(e => { entryMap[e.date] = e.rest_day ? 'rest' : 'workout'; });

    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (cap - 1));

    // Pad to previous Monday (dow 0=Sun … 6=Sat → iso: Mon=0)
    const isoDow = (startDate.getDay() + 6) % 7; // 0=Mon
    const cells = Array(isoDow).fill(null);

    for (let i = cap - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = formatDate(d);
      cells.push({ dateStr, label: d.getDate(), status: entryMap[dateStr] || 'none' });
    }
    return cells;
  };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  const calendarCells = buildCalendar();

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/fitness" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">Fitness Analytics</h1>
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
        <div className={styles.statCard}><div className={styles.statValue}>{workoutDays}</div><div className={styles.statLabel}>Workout Days</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{restDays}</div><div className={styles.statLabel}>Rest Days</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{Math.min(consistency, 100)}%</div><div className={styles.statLabel}>Consistency</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{streaks.current}</div><div className={styles.statLabel}>Current Streak</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{streaks.best}</div><div className={styles.statLabel}>Best Streak</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgPerWeek}</div><div className={styles.statLabel}>Avg/Week</div></div>
      </div>

      {/* Workout frequency */}
      {workoutData.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Workout Frequency</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workoutData} layout="vertical" margin={{ left: 60, right: 16, top: 0, bottom: 0 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={55} />
                <Tooltip />
                <Bar dataKey="count" fill="#5B5FEF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Weekly volume */}
      {weeklyVolume().length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Weekly Volume</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyVolume()} margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#34C759" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Current vs last month */}
      {monthlyData().length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Monthly Comparison</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData()} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="sessions" fill="#34C759" radius={[4, 4, 0, 0]} name="Workout" />
                <Bar dataKey="rest"     fill="rgba(0,122,255,0.45)" radius={[4, 4, 0, 0]} name="Rest" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Training calendar heatmap */}
      {calendarCells.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Training Calendar</div>
          {/* Day headers Mon–Sun */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
            {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 9, color: 'var(--label-tertiary)' }}>{d}</div>
            ))}
          </div>
          {/* Day cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {calendarCells.map((cell, i) => (
              <div key={i} style={{
                aspectRatio: '1', borderRadius: 4,
                background: !cell ? 'transparent'
                  : cell.status === 'workout' ? CELL_WORKOUT
                  : cell.status === 'rest'    ? CELL_REST
                  : CELL_EMPTY,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 9,
                color: !cell || cell.status === 'none' ? 'var(--label-tertiary)' : '#fff',
              }}>
                {cell?.label}
              </div>
            ))}
          </div>
          {/* Legend */}
          <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
            {[[CELL_WORKOUT, 'Workout'], [CELL_REST, 'Rest'], [CELL_EMPTY, 'No entry']].map(([color, label]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: color, border: '0.5px solid var(--separator)' }} />
                <span style={{ fontSize: 10, color: 'var(--label-secondary)' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tag usage donut */}
      {tagData.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Tag Usage</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={tagData} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {tagData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {entries.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <p className="empty-state-text">No data for this period. Start logging!</p>
        </div>
      )}
    </div>
  );
}
