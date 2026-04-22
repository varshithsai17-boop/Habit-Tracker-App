'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatDate, subDays, formatDisplayDate } from '@/lib/utils/dates';
import { AI_TONES } from '@/lib/constants';
import Link from 'next/link';
import styles from './ai.module.css';

export default function AIAnalysisPage() {
  const supabase = createClient();
  const [startDate, setStartDate] = useState(formatDate(subDays(new Date(), 29)));
  const [endDate, setEndDate] = useState(formatDate(new Date()));
  const [tone, setTone] = useState('normal');
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const [pastAnalyses, setPastAnalyses] = useState([]);
  const [loadingPast, setLoadingPast] = useState(true);

  useEffect(() => { loadPastAnalyses(); }, []);

  const loadPastAnalyses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data } = await supabase.from('ai_analyses').select('*')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(5);
    setPastAnalyses(data || []);
    setLoadingPast(false);
  };

  const generateAnalysis = async () => {
    setLoading(true);
    setAnalysis('');
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate, endDate, tone }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAnalysis(data.analysis);
      loadPastAnalyses();
    } catch (err) {
      setAnalysis('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <Link href="/analytics" className="btn btn-ghost btn-sm">← Back</Link>
        <h1 className="page-title">AI Analysis</h1>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="grid-2" style={{ marginBottom: 'var(--space-4)' }}>
          <div className="input-group">
            <label className="input-label">From</label>
            <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="input-group">
            <label className="input-label">To</label>
            <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        <div style={{ marginBottom: 'var(--space-4)' }}>
          <label className="input-label">Tone</label>
          <div className="tabs" style={{ marginTop: 'var(--space-2)' }}>
            {AI_TONES.map(t => (
              <button key={t.value} className={`tab ${tone === t.value ? 'active' : ''}`} onClick={() => setTone(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: 'var(--space-1)' }}>
            {AI_TONES.find(t => t.value === tone)?.description}
          </p>
        </div>

        <button className="btn btn-primary btn-lg btn-full" onClick={generateAnalysis} disabled={loading}>
          {loading ? (
            <span className="flex gap-2" style={{ alignItems: 'center' }}>
              <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Analyzing...
            </span>
          ) : '🔍 Generate Analysis'}
        </button>
      </div>

      {/* Analysis Result */}
      {analysis && (
        <div className={`card ${styles.analysisResult}`}>
          <h3 style={{ fontWeight: 700, marginBottom: 'var(--space-3)' }}>Analysis Result</h3>
          <div className={styles.analysisText}>
            {analysis.split('\n').map((line, i) => (
              <p key={i} style={{ marginBottom: line ? 'var(--space-2)' : 'var(--space-4)' }}>{line}</p>
            ))}
          </div>
        </div>
      )}

      {/* Past Analyses */}
      {pastAnalyses.length > 0 && (
        <div style={{ marginTop: 'var(--space-5)' }}>
          <h2 className="section-title">Past Analyses</h2>
          <div className="flex-col gap-3">
            {pastAnalyses.map(a => (
              <button key={a.id} className="card" onClick={() => setAnalysis(a.analysis_text)}
                style={{ cursor: 'pointer', textAlign: 'left', border: 'none', width: '100%' }}>
                <div className="flex-between">
                  <span style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>
                    {formatDisplayDate(a.start_date)} — {formatDisplayDate(a.end_date)}
                  </span>
                  <span className={`badge badge-${a.tone === 'brutal' ? 'danger' : a.tone === 'strict' ? 'warning' : 'primary'}`}>
                    {a.tone}
                  </span>
                </div>
                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: 'var(--space-1)' }}>
                  {a.analysis_text?.slice(0, 100)}...
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
