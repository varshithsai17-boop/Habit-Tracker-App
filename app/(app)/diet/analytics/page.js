'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, subDays } from '@/lib/utils/dates';
import Link from 'next/link';
import styles from '../../analytics.module.css';
import {
  LineChart, Line, ComposedChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const PERIODS = [
  { label: '7d',  days: 7 },
  { label: '14d', days: 14 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: 'All', days: 3650 },
];

export default function DietAnalyticsPage() {
  const supabase = createClient();
  const [period, setPeriod] = useState(30);
  const [entries, setEntries] = useState([]);
  const [mealData, setMealData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(period); }, [period]);

  const loadData = async (p) => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const start = formatDate(subDays(new Date(), p));
    const end = formatDate(new Date());

    const { data: ent } = await supabase.from('diet_entries')
      .select('id, date, water_ml')
      .eq('user_id', user.id).gte('date', start).lte('date', end).order('date');

    const entryIds = (ent || []).map(e => e.id);
    let meals = [];
    if (entryIds.length > 0) {
      const { data: m } = await supabase.from('diet_entry_meals')
        .select('diet_entry_id, meal_name, diet_entry_meal_ingredients(protein, carbs, fat, calories)')
        .in('diet_entry_id', entryIds);
      meals = m || [];
    }

    const dailyMap = {};
    (ent || []).forEach(e => {
      dailyMap[e.date] = { date: e.date, water: e.water_ml || 0, calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 };
    });
    meals.forEach(m => {
      const entry = (ent || []).find(e => e.id === m.diet_entry_id);
      if (!entry) return;
      const day = dailyMap[entry.date];
      if (!day) return;
      day.meals++;
      (m.diet_entry_meal_ingredients || []).forEach(ing => {
        day.calories += Number(ing.calories) || 0;
        day.protein  += Number(ing.protein)  || 0;
        day.carbs    += Number(ing.carbs)    || 0;
        day.fat      += Number(ing.fat)      || 0;
      });
    });
    setEntries(Object.values(dailyMap));

    const dishMap = {};
    meals.forEach(m => { dishMap[m.meal_name] = (dishMap[m.meal_name] || 0) + 1; });
    setMealData(
      Object.entries(dishMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
    );
    setLoading(false);
  };

  const n = entries.length;
  const avgCal    = n ? Math.round(entries.reduce((s, e) => s + e.calories, 0) / n) : 0;
  const avgProtein = n ? Math.round(entries.reduce((s, e) => s + e.protein, 0) / n) : 0;
  const avgCarbs   = n ? Math.round(entries.reduce((s, e) => s + e.carbs,   0) / n) : 0;
  const avgFat     = n ? Math.round(entries.reduce((s, e) => s + e.fat,     0) / n) : 0;
  const avgWater   = n ? Math.round(entries.reduce((s, e) => s + e.water,   0) / n) : 0;
  const totalMeals = entries.reduce((s, e) => s + e.meals, 0);

  const macroSplit = [
    { name: 'Protein', value: Math.round(entries.reduce((s, e) => s + e.protein, 0)) },
    { name: 'Carbs',   value: Math.round(entries.reduce((s, e) => s + e.carbs,   0)) },
    { name: 'Fat',     value: Math.round(entries.reduce((s, e) => s + e.fat,     0)) },
  ].filter(m => m.value > 0);

  const chartData = entries.map(e => ({
    date:    e.date.slice(5),
    cal:     Math.round(e.calories),
    protein: Math.round(e.protein),
    carbs:   Math.round(e.carbs),
    fat:     Math.round(e.fat),
    water:   e.water,
  }));

  // 7-day rolling average for calories
  const chartDataWithAvg = chartData.map((d, i) => {
    const slice = chartData.slice(Math.max(0, i - 6), i + 1);
    return { ...d, avg7: Math.round(slice.reduce((s, w) => s + w.cal, 0) / slice.length) };
  });

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/diet" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">Diet Analytics</h1>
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
        <div className={styles.statCard}><div className={styles.statValue}>{avgCal}</div><div className={styles.statLabel}>Avg Cal/day</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgProtein}g</div><div className={styles.statLabel}>Avg Protein</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgCarbs}g</div><div className={styles.statLabel}>Avg Carbs</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgFat}g</div><div className={styles.statLabel}>Avg Fat</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{avgWater >= 1000 ? `${(avgWater/1000).toFixed(1)}L` : `${avgWater}ml`}</div><div className={styles.statLabel}>Avg Water</div></div>
        <div className={styles.statCard}><div className={styles.statValue}>{totalMeals}</div><div className={styles.statLabel}>Total Meals</div></div>
      </div>

      {/* Daily Calories + 7-day rolling avg */}
      {chartDataWithAvg.length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Daily Calories</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartDataWithAvg} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="cal" fill="rgba(255,59,48,0.2)" radius={[3, 3, 0, 0]} name="Calories" />
                <Line type="monotone" dataKey="avg7" stroke="#FF3B30" strokeWidth={2} dot={false} name="7-day avg" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Multi-line macros: protein=yellow, carbs=blue, fat=red */}
      {chartData.length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Daily Macros</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="protein" stroke="#FFCC00" strokeWidth={2} dot={false} name="Protein" />
                <Line type="monotone" dataKey="carbs"   stroke="#007AFF" strokeWidth={2} dot={false} name="Carbs" />
                <Line type="monotone" dataKey="fat"     stroke="#FF3B30" strokeWidth={2} dot={false} name="Fat" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Macro split donut */}
      {macroSplit.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Macro Split (Period Total)</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={macroSplit} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  <Cell fill="#FFCC00" />
                  <Cell fill="#007AFF" />
                  <Cell fill="#FF3B30" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Water intake — line chart */}
      {chartData.length > 1 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Daily Water Intake</div>
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(1)}L` : v} />
                <Tooltip formatter={v => [v >= 1000 ? `${(v/1000).toFixed(1)}L` : `${v}ml`, 'Water']} />
                <Line type="monotone" dataKey="water" stroke="#007AFF" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Most eaten meals — clean ranked list */}
      {mealData.length > 0 && (
        <div className={styles.chartCard}>
          <div className={styles.chartTitle}>Most Eaten Meals</div>
          {mealData.map((meal, i) => (
            <div key={i} className={styles.comboRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                  background: i === 0 ? '#FF9500' : i === 1 ? '#8E8E93' : i === 2 ? '#AF52DE' : 'var(--fill)',
                  color: i < 3 ? '#fff' : 'var(--label-secondary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700,
                }}>{i + 1}</span>
                <span style={{ fontSize: 'var(--font-size-subhead)' }}>{meal.name}</span>
              </div>
              <span style={{
                background: 'var(--fill-tertiary)', color: 'var(--label-secondary)',
                borderRadius: 'var(--radius-full)', padding: '3px 10px',
                fontSize: 'var(--font-size-footnote)', fontWeight: 600,
              }}>{meal.count}×</span>
            </div>
          ))}
        </div>
      )}

      {entries.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <p className="empty-state-text">No diet data for this period.</p>
        </div>
      )}
    </div>
  );
}
