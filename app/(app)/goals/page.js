'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TRACKER_CONFIG, GOAL_PERIODS, METRIC_TYPES } from '@/lib/constants';
import { Icon } from '@/components/ui/Icons';
import { formatDisplayDate, getDaysRemaining, formatDate } from '@/lib/utils/dates';

export default function GoalsPage() {
  const supabase = createClient();
  const [goals, setGoals] = useState([]);
  const [tab, setTab] = useState('active');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState('');
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };
  const [form, setForm] = useState({
    title: '', description: '', tracker_type: 'overall', goal_period: 'weekly',
    start_date: formatDate(new Date()), end_date: '', metric_type: 'count', target_value: ''
  });

  useEffect(() => { loadGoals(); }, [tab]);

  const loadGoals = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const query = supabase.from('goals').select('*').eq('user_id', user.id).order('end_date', { ascending: true });

    if (tab === 'active') query.eq('status', 'active');
    else if (tab === 'completed') query.eq('status', 'completed');
    else query.in('status', ['failed', 'expired']);

    const { data } = await query;
    setGoals(data || []);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.target_value) return;
    const { data: { user } } = await supabase.auth.getUser();

    // Auto-calculate end date for non-custom periods
    let endDate = form.end_date;
    const start = new Date(form.start_date);
    if (form.goal_period === 'weekly') {
      endDate = formatDate(new Date(start.getTime() + 6 * 86400000));
    } else if (form.goal_period === 'monthly') {
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      endDate = formatDate(end);
    } else if (form.goal_period === 'yearly') {
      const end = new Date(start);
      end.setFullYear(end.getFullYear() + 1);
      endDate = formatDate(end);
    }

    const payload = {
      user_id: user.id, title: form.title, description: form.description || null,
      tracker_type: form.tracker_type, goal_period: form.goal_period,
      start_date: form.start_date, end_date: endDate,
      metric_type: form.metric_type, target_value: parseFloat(form.target_value),
    };

    if (editingId) {
      await supabase.from('goals').update(payload).eq('id', editingId);
      showToast('Updated');
    } else {
      await supabase.from('goals').insert(payload);
      showToast('Saved');
    }

    resetForm();
    loadGoals();
  };

  const resetForm = () => {
    setForm({ title: '', description: '', tracker_type: 'overall', goal_period: 'weekly',
      start_date: formatDate(new Date()), end_date: '', metric_type: 'count', target_value: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (goal) => {
    setForm({
      title: goal.title, description: goal.description || '',
      tracker_type: goal.tracker_type, goal_period: goal.goal_period,
      start_date: goal.start_date, end_date: goal.end_date,
      metric_type: goal.metric_type, target_value: goal.target_value.toString(),
    });
    setEditingId(goal.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this goal?')) return;
    await supabase.from('goals').delete().eq('id', id);
    showToast('Deleted');
    loadGoals();
  };

  const getProgress = (goal) => {
    if (!goal.target_value) return 0;
    return Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));
  };

  const getStatusColor = (goal) => {
    const progress = getProgress(goal);
    const daysLeft = getDaysRemaining(goal.end_date);
    const totalDays = Math.max(1, Math.round((new Date(goal.end_date) - new Date(goal.start_date)) / 86400000));
    const timeProgress = ((totalDays - daysLeft) / totalDays) * 100;

    if (progress >= 100) return 'success';
    if (progress >= timeProgress - 10) return 'primary';
    return 'danger';
  };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Goals</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ New Goal</button>
      </div>

      <div className="tabs" style={{ marginBottom: 'var(--space-5)' }}>
        {['active', 'completed', 'failed'].map(t => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {!showForm && (
        <div className="flex-col gap-3">
          {goals.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon">🎯</div>
              <p className="empty-state-text">No {tab} goals</p>
            </div>
          ) : goals.map(goal => {
            const progress = getProgress(goal);
            const daysLeft = getDaysRemaining(goal.end_date);
            const statusColor = getStatusColor(goal);
            return (
              <div key={goal.id} className="card">
                <div className="flex-between" style={{ marginBottom: 'var(--space-2)' }}>
                  <div className="flex gap-2" style={{ alignItems: 'center' }}>
                    <span>{TRACKER_CONFIG[goal.tracker_type]?.icon || '🎯'}</span>
                    <span style={{ fontWeight: 700 }}>{goal.title}</span>
                  </div>
                  {tab === 'active' && (
                    <div className="flex gap-1">
                      <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(goal)}><Icon name="pencil" size={15} color="var(--ios-blue)" /></button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(goal.id)}><Icon name="trash" size={15} color="var(--ios-red)" /></button>
                    </div>
                  )}
                </div>
                {goal.description && <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>{goal.description}</p>}
                <div className="progress-bar" style={{ marginBottom: 'var(--space-2)' }}>
                  <div className="progress-fill" style={{ width: `${progress}%`, background: statusColor === 'success' ? 'var(--success)' : statusColor === 'danger' ? 'var(--danger)' : undefined }} />
                </div>
                <div className="flex-between" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                  <span>{goal.current_value}/{goal.target_value} ({progress}%)</span>
                  <span className={`badge badge-${statusColor}`}>
                    {tab === 'active' ? `${daysLeft}d left` : goal.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-4)' }}>{editingId ? 'Edit Goal' : 'New Goal'}</h3>

          <div className="input-group" style={{ marginBottom: 'var(--space-3)' }}>
            <label className="input-label">Title</label>
            <input className="input" value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} placeholder="e.g. 5 workouts this week" />
          </div>

          <div className="input-group" style={{ marginBottom: 'var(--space-3)' }}>
            <label className="input-label">Description (optional)</label>
            <textarea className="input textarea" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
          </div>

          <div className="grid-2" style={{ marginBottom: 'var(--space-3)' }}>
            <div className="input-group">
              <label className="input-label">Tracker</label>
              <select className="input" value={form.tracker_type} onChange={(e) => setForm({...form, tracker_type: e.target.value})}>
                <option value="overall">Overall</option>
                {Object.entries(TRACKER_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.icon} {v.name}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Period</label>
              <select className="input" value={form.goal_period} onChange={(e) => setForm({...form, goal_period: e.target.value})}>
                {GOAL_PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
          </div>

          {form.goal_period === 'custom' && (
            <div className="grid-2" style={{ marginBottom: 'var(--space-3)' }}>
              <div className="input-group">
                <label className="input-label">Start</label>
                <input type="date" className="input" value={form.start_date} onChange={(e) => setForm({...form, start_date: e.target.value})} />
              </div>
              <div className="input-group">
                <label className="input-label">End</label>
                <input type="date" className="input" value={form.end_date} onChange={(e) => setForm({...form, end_date: e.target.value})} />
              </div>
            </div>
          )}

          <div className="grid-2" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="input-group">
              <label className="input-label">Metric</label>
              <select className="input" value={form.metric_type} onChange={(e) => setForm({...form, metric_type: e.target.value})}>
                {METRIC_TYPES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Target</label>
              <input type="number" className="input" value={form.target_value} onChange={(e) => setForm({...form, target_value: e.target.value})} placeholder="e.g. 5" />
            </div>
          </div>

          <button className="btn btn-primary btn-full" onClick={handleSave}>{editingId ? 'Update Goal' : 'Create Goal'}</button>
          <button className="btn btn-ghost btn-full" onClick={resetForm} style={{ marginTop: 'var(--space-2)' }}>Cancel</button>
        </div>
      )}
    </div>
  );
}
