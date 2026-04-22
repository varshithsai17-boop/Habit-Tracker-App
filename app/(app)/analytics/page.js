'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, subDays } from '@/lib/utils/dates';
import { TRACKER_CONFIG } from '@/lib/constants';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import Link from 'next/link';
import styles from './analytics.module.css';

const COLORS = ['#5B5FEF', '#AF52DE', '#34C759', '#FF9500', '#FF3B30', '#007AFF', '#FFCC00'];

export default function AnalyticsPage() {
  const supabase = createClient();
  const [range, setRange] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [loading, setLoading] = useState(true);
  const [fitnessData, setFitnessData] = useState([]);
  const [nofapData, setNofapData] = useState([]);
  const [dietData, setDietData] = useState([]);
  const [gmatData, setGmatData] = useState([]);
  const [pointsData, setPointsData] = useState([]);
  const [workoutDist, setWorkoutDist] = useState([]);

  const getRange = () => {
    const end = formatDate(new Date());
    if (range === 'custom') return { start: customStart, end: customEnd || end };
    const days = range === '7d' ? 6 : range === '30d' ? 29 : 89;
    return { start: formatDate(subDays(new Date(), days)), end };
  };

  useEffect(() => { loadAnalytics(); }, [range, customStart, customEnd]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { start, end } = getRange();
      if (!start) { setLoading(false); return; }

      const [
        { data: fitness }, { data: nofap }, { data: diet },
        { data: gmat }, { data: points }
      ] = await Promise.all([
        supabase.from('fitness_entries').select('date, rest_day').eq('user_id', user.id).gte('date', start).lte('date', end).order('date'),
        supabase.from('nofap_entries').select('date, count').eq('user_id', user.id).gte('date', start).lte('date', end).order('date'),
        supabase.from('diet_entries').select('date, water_ml, diet_entry_meals(diet_entry_meal_ingredients(calories, protein, carbs, fat))').eq('user_id', user.id).gte('date', start).lte('date', end).order('date'),
        supabase.from('gmat_entries').select('date, hours_studied').eq('user_id', user.id).gte('date', start).lte('date', end).order('date'),
        supabase.from('points_ledger').select('date, points, tracker_type').eq('user_id', user.id).gte('date', start).lte('date', end).order('date'),
      ]);

      setFitnessData((fitness || []).map(f => ({ date: f.date.slice(5), active: f.rest_day ? 0 : 1 })));
      setNofapData((nofap || []).map(n => ({ date: n.date.slice(5), count: n.count })));

      setDietData((diet || []).map(d => {
        let cal = 0, p = 0, c = 0, f2 = 0;
        d.diet_entry_meals?.forEach(m => m.diet_entry_meal_ingredients?.forEach(i => {
          cal += parseFloat(i.calories) || 0; p += parseFloat(i.protein) || 0;
          c += parseFloat(i.carbs) || 0; f2 += parseFloat(i.fat) || 0;
        }));
        return { date: d.date.slice(5), calories: Math.round(cal), protein: Math.round(p), water: d.water_ml };
      }));

      setGmatData((gmat || []).map(g => ({ date: g.date.slice(5), hours: parseFloat(g.hours_studied) })));

      // Points by day
      const ptsByDay = {};
      (points || []).forEach(p => {
        const d = p.date.slice(5);
        ptsByDay[d] = (ptsByDay[d] || 0) + p.points;
      });
      setPointsData(Object.entries(ptsByDay).map(([date, pts]) => ({ date, points: pts })));

    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        <Link href="/analytics/ai" className="btn btn-primary btn-sm">AI Analysis</Link>
      </div>

      {/* Range picker */}
      <div className="tabs" style={{ marginBottom: 'var(--space-5)' }}>
        {['7d', '30d', '90d', 'custom'].map(r => (
          <button key={r} className={`tab ${range === r ? 'active' : ''}`} onClick={() => setRange(r)}>
            {r === 'custom' ? 'Custom' : r}
          </button>
        ))}
      </div>

      {range === 'custom' && (
        <div className="grid-2" style={{ marginBottom: 'var(--space-5)' }}>
          <div className="input-group">
            <label className="input-label">From</label>
            <input type="date" className="input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
          </div>
          <div className="input-group">
            <label className="input-label">To</label>
            <input type="date" className="input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          </div>
        </div>
      )}

      {/* Fitness chart */}
      {fitnessData.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <h3 className="section-title">💪 Fitness Activity</h3>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
            {fitnessData.filter(d => d.active).length} active days / {fitnessData.length} logged
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={fitnessData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis hide />
              <Tooltip />
              <Bar dataKey="active" fill="var(--fitness-color)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* NoFap chart */}
      {nofapData.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <h3 className="section-title">🧠 No Fap Trend</h3>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
            {nofapData.filter(d => d.count === 0).length} clean days
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={nofapData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="var(--nofap-color)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Diet chart */}
      {dietData.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <h3 className="section-title">🍽️ Daily Calories</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={dietData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="calories" fill="var(--diet-color)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* GMAT chart */}
      {gmatData.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <h3 className="section-title">📚 GMAT Study Hours</h3>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
            Total: {gmatData.reduce((s, d) => s + d.hours, 0).toFixed(1)} hours
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={gmatData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="hours" stroke="var(--gmat-color)" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Points chart */}
      {pointsData.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
          <h3 className="section-title">🏆 Points Trend</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={pointsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="points" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {fitnessData.length === 0 && nofapData.length === 0 && dietData.length === 0 && gmatData.length === 0 && (
        <div className="card empty-state">
          <div className="empty-state-icon">📊</div>
          <p className="empty-state-text">No data found for this period. Start logging entries!</p>
        </div>
      )}
    </div>
  );
}
