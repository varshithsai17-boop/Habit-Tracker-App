'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SettingsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [brutalMode, setBrutalMode] = useState(false);
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState('system');
  const [newTagName, setNewTagName] = useState('');
  const [newTagTracker, setNewTagTracker] = useState('');
  const [tags, setTags] = useState([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadSettings();
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') setTheme(saved);
    else setTheme('system');
  }, []);

  const handleThemeChange = (value) => {
    setTheme(value);
    if (value === 'system') {
      localStorage.removeItem('theme');
      document.documentElement.removeAttribute('data-theme');
    } else {
      localStorage.setItem('theme', value);
      document.documentElement.setAttribute('data-theme', value);
    }
  };

  const loadSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: s } = await supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle();
    if (s) {
      setSettings(s);
      setTelegramChatId(s.telegram_chat_id || '');
      setBrutalMode(s.brutal_mode_enabled || false);
    }

    const { data: tagData } = await supabase.from('tags').select('*').eq('user_id', user.id).order('name');
    setTags(tagData || []);
    setLoading(false);
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const payload = { user_id: user.id, telegram_chat_id: telegramChatId || null, brutal_mode_enabled: brutalMode, updated_at: new Date().toISOString() };

    if (settings) {
      await supabase.from('user_settings').update(payload).eq('id', settings.id);
    } else {
      await supabase.from('user_settings').insert(payload);
    }
    showToast('Settings saved');
    setSaving(false);
  };

  const handleAddTag = async () => {
    if (!newTagName.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('tags').insert({ user_id: user.id, name: newTagName, tracker_type: newTagTracker || null });
    setNewTagName('');
    setNewTagTracker('');
    loadSettings();
  };

  const handleDeleteTag = async (id) => {
    if (!confirm('Delete tag?')) return;
    await supabase.from('tags').delete().eq('id', id);
    loadSettings();
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate: '2020-01-01', endDate: new Date().toISOString().slice(0, 10) }) });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tracker-export-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { console.error(err); }
    finally { setExporting(false); }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  if (loading) return <div className="page"><div className="loading-center"><div className="spinner" /></div></div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      {/* General */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <h3 className="section-title">General</h3>

        {/* Appearance */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <span style={{ fontWeight: 600, fontSize: 'var(--font-size-subhead)' }}>Appearance</span>
          <div style={{ display: 'flex', background: 'var(--fill-tertiary)', borderRadius: 8, padding: 2, gap: 0 }}>
            {['Light', 'System', 'Dark'].map(opt => (
              <button
                key={opt}
                onClick={() => handleThemeChange(opt.toLowerCase())}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  fontSize: 'var(--font-size-footnote)',
                  fontWeight: theme === opt.toLowerCase() ? 600 : 400,
                  background: theme === opt.toLowerCase() ? 'var(--bg-secondary)' : 'transparent',
                  color: 'var(--label)',
                  boxShadow: theme === opt.toLowerCase() ? '0 1px 3px rgba(0,0,0,0.12)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >{opt}</button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <div>
            <span style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>Brutal Mode 🔥</span>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Enable harsh AI feedback with cussing</p>
          </div>
          <button className={`toggle ${brutalMode ? 'active' : ''}`} onClick={() => setBrutalMode(!brutalMode)} />
        </div>

        <div className="input-group" style={{ marginBottom: 'var(--space-4)' }}>
          <label className="input-label">Telegram Chat ID</label>
          <input className="input" value={telegramChatId} onChange={(e) => setTelegramChatId(e.target.value)} placeholder="Your Telegram chat ID" />
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: 'var(--space-1)' }}>
            Message @userinfobot on Telegram to get your chat ID
          </p>
        </div>

        <button className="btn btn-primary btn-full" onClick={handleSaveSettings} disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Tags Management */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <h3 className="section-title">Tags</h3>

        <div className="flex gap-2" style={{ marginBottom: 'var(--space-3)' }}>
          <input className="input" value={newTagName} onChange={(e) => setNewTagName(e.target.value)} placeholder="Tag name" style={{ flex: 1 }} />
          <select className="input" value={newTagTracker} onChange={(e) => setNewTagTracker(e.target.value)} style={{ width: 100 }}>
            <option value="">Global</option>
            <option value="fitness">Fitness</option>
            <option value="nofap">No Fap</option>
            <option value="diet">Diet</option>
            <option value="gmat">GMAT</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={handleAddTag}>+</button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {tags.map(tag => (
            <div key={tag.id} className="chip" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              {tag.name}
              {tag.tracker_type && <span style={{ fontSize: 10, opacity: 0.6 }}>({tag.tracker_type})</span>}
              <button onClick={() => handleDeleteTag(tag.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, padding: 0, marginLeft: 2 }}>✕</button>
            </div>
          ))}
        </div>
      </div>

      {/* Reminders */}
      <Link href="/settings/reminders" className="card flex-between" style={{ marginBottom: 'var(--space-4)', textDecoration: 'none', display: 'flex' }}>
        <div>
          <span style={{ fontWeight: 600 }}>Reminders</span>
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>Configure Telegram reminder times</p>
        </div>
        <span>›</span>
      </Link>

      {/* Export */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <h3 className="section-title">Data</h3>
        <button className="btn btn-secondary btn-full" onClick={handleExport} disabled={exporting} style={{ marginBottom: 'var(--space-2)' }}>
          {exporting ? 'Exporting...' : 'Export All Data (Excel)'}
        </button>
      </div>

      {/* Logout */}
      <button className="btn btn-danger btn-full" onClick={handleLogout}>Sign Out</button>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
