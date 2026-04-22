'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { TRACKER_CONFIG } from '@/lib/constants';
import Link from 'next/link';

export default function RemindersPage() {
  const supabase = createClient();
  const [reminders, setReminders] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  useEffect(() => { loadReminders(); }, []);

  const loadReminders = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('reminder_settings').select('*').eq('user_id', user.id);

    const map = {};
    (data || []).forEach(r => { map[r.tracker_type] = r; });
    setReminders(map);
    setLoading(false);
  };

  const handleToggle = async (trackerType) => {
    const { data: { user } } = await supabase.auth.getUser();
    const existing = reminders[trackerType];

    if (existing) {
      await supabase.from('reminder_settings').update({ enabled: !existing.enabled }).eq('id', existing.id);
    } else {
      await supabase.from('reminder_settings').insert({ user_id: user.id, tracker_type: trackerType, enabled: true });
    }
    loadReminders();
  };

  const handleUpdate = async (trackerType, field, value) => {
    const existing = reminders[trackerType];
    if (!existing) return;
    await supabase.from('reminder_settings').update({ [field]: value }).eq('id', existing.id);
    loadReminders();
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/settings" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">Reminders</h1>
      </div>

      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-5)' }}>
        Reminders are sent via Telegram if a tracker hasn&apos;t been filled for the day.
      </p>

      <div className="flex-col gap-4">
        {Object.entries(TRACKER_CONFIG).map(([key, config]) => {
          const r = reminders[key];
          const enabled = r?.enabled || false;
          return (
            <div key={key} className="card">
              <div className="flex-between" style={{ marginBottom: enabled ? 'var(--space-3)' : 0 }}>
                <div className="flex gap-3" style={{ alignItems: 'center' }}>
                  <span style={{ fontSize: 24 }}>{config.icon}</span>
                  <span style={{ fontWeight: 600 }}>{config.name}</span>
                </div>
                <button className={`toggle ${enabled ? 'active' : ''}`} onClick={() => handleToggle(key)} />
              </div>

              {enabled && (
                <div style={{ paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border)' }}>
                  <div className="grid-2" style={{ gap: 'var(--space-3)' }}>
                    <div className="input-group">
                      <label className="input-label">Reminder Time</label>
                      <input type="time" className="input" value={r?.reminder_time || '20:00'}
                        onChange={(e) => handleUpdate(key, 'reminder_time', e.target.value)} />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Cutoff Time</label>
                      <input type="time" className="input" value={r?.cutoff_time || '23:00'}
                        onChange={(e) => handleUpdate(key, 'cutoff_time', e.target.value)} />
                    </div>
                  </div>

                  <div className="flex-between" style={{ marginTop: 'var(--space-3)' }}>
                    <div>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500 }}>Follow-up reminder</span>
                      <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                        Send again after {r?.followup_delay_minutes || 60} min
                      </p>
                    </div>
                    <button className={`toggle ${r?.followup_enabled ? 'active' : ''}`}
                      onClick={() => handleUpdate(key, 'followup_enabled', !r?.followup_enabled)} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
