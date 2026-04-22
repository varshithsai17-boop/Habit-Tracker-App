'use client';

import { useEffect } from 'react';

/**
 * iOS-style Action Sheet
 * 
 * Props:
 *   open: boolean
 *   title?: string
 *   message?: string
 *   actions: [{ label, onClick, destructive?, bold? }]
 *   onCancel: () => void
 */
export default function ActionSheet({ open, title, message, actions = [], onCancel }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="action-sheet-overlay" onClick={onCancel}>
      <div className="action-sheet-container" onClick={(e) => e.stopPropagation()}>
        {/* Action group */}
        <div className="action-sheet-group">
          {(title || message) && (
            <div className="action-sheet-header">
              {title && <div className="action-sheet-title">{title}</div>}
              {message && <div className="action-sheet-message">{message}</div>}
            </div>
          )}
          {actions.map((action, i) => (
            <button
              key={i}
              className={`action-sheet-btn ${action.destructive ? 'destructive' : ''} ${action.bold ? 'bold' : ''}`}
              onClick={action.onClick}
            >
              {action.label}
            </button>
          ))}
        </div>

        {/* Cancel */}
        <div className="action-sheet-group">
          <button className="action-sheet-btn bold" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>

      <style jsx>{`
        .action-sheet-overlay {
          position: fixed;
          inset: 0;
          z-index: 2000;
          background: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          animation: fadeIn 0.15s ease;
          padding: 8px;
          padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
        }

        .action-sheet-container {
          width: 100%;
          max-width: 400px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          animation: slideUp 0.3s cubic-bezier(0.32, 0.72, 0, 1);
        }

        .action-sheet-group {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(40px);
          -webkit-backdrop-filter: blur(40px);
          border-radius: 14px;
          overflow: hidden;
        }

        .action-sheet-header {
          text-align: center;
          padding: 16px;
          border-bottom: 0.5px solid rgba(60, 60, 67, 0.29);
        }

        .action-sheet-title {
          font-size: 13px;
          font-weight: 600;
          color: #8E8E93;
        }

        .action-sheet-message {
          font-size: 13px;
          color: #8E8E93;
          margin-top: 2px;
        }

        .action-sheet-btn {
          display: block;
          width: 100%;
          padding: 18px 16px;
          font-size: 20px;
          font-weight: 400;
          color: #007AFF;
          text-align: center;
          background: transparent;
          border: none;
          border-bottom: 0.5px solid rgba(60, 60, 67, 0.29);
          cursor: pointer;
          font-family: -apple-system, system-ui, sans-serif;
          -webkit-tap-highlight-color: transparent;
        }

        .action-sheet-btn:last-child {
          border-bottom: none;
        }

        .action-sheet-btn:active {
          background: rgba(0, 0, 0, 0.05);
        }

        .action-sheet-btn.destructive {
          color: #FF3B30;
        }

        .action-sheet-btn.bold {
          font-weight: 600;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
