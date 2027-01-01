import React, { useState } from 'react';
import { Cloud, X, CheckCircle2, AlertCircle, Upload, RefreshCw } from 'lucide-react';
import { createSupabaseClientFromConfig, fetchAllFromSupabase } from '../lib/storage';

export default function SupabaseSettingsModal({
  config,
  isConnected,
  onSaveAndConnect,
  onPushLocalToCloud,
  onDisconnect,
  onClose,
}) {
  const [url, setUrl] = useState(config?.url || '');
  const [anonKey, setAnonKey] = useState(config?.anonKey || '');
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState(null); // { ok, msg }

  const handleTestAndConnect = async (e) => {
    e.preventDefault();
    if (!url.trim() || !anonKey.trim()) {
      setStatus({ ok: false, msg: 'Please enter both Supabase Project URL and Anon Public Key.' });
      return;
    }
    setTesting(true);
    setStatus(null);
    try {
      const client = createSupabaseClientFromConfig({ url: url.trim(), anonKey: anonKey.trim() });
      if (!client) throw new Error('Could not initialize Supabase client.');
      await fetchAllFromSupabase(client);
      await onSaveAndConnect({ url: url.trim(), anonKey: anonKey.trim() });
      setStatus({ ok: true, msg: 'Connected! Live cloud sync is now active.' });
    } catch (err) {
      setStatus({
        ok: false,
        msg: `Connection failed: ${err?.message || String(err)}. Make sure you ran supabase/schema.sql in your Supabase SQL Editor first.`,
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Cloud size={20} color="#2563eb" />
            <span>Supabase Cloud Sync Settings</span>
            <span className={`chip ${isConnected ? 'chip-green' : ''}`} style={{ fontSize: 11 }}>
              {isConnected ? 'Connected' : 'Local Mode'}
            </span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleTestAndConnect}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 12,
                padding: 12,
                fontSize: 13,
                color: '#1e3a8a',
                lineHeight: 1.5,
              }}
            >
              <strong>How shared sync works:</strong> Right now BetterMe saves everything safely on this computer. Whenever you and Prachi are ready to see live data together across UAE & India, paste your free Supabase Project URL & Anon Key below (after running <code>supabase/schema.sql</code> — full steps are in <code>GITHUB_SUPABASE_GUIDE.md</code>).
            </div>

            {status && (
              <div
                className="banner"
                style={{
                  background: status.ok ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${status.ok ? '#a7f3d0' : '#fecaca'}`,
                  color: status.ok ? '#047857' : '#b91c1c',
                  padding: '10px 12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {status.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{status.msg}</span>
                </div>
              </div>
            )}

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Supabase Project URL</label>
              <input
                className="input"
                placeholder="https://xxxxxxxxxxxx.supabase.co"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Supabase Anon (Public) Key</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
            {isConnected && (
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginRight: 'auto', color: '#dc2626' }}
                  onClick={onDisconnect}
                >
                  Switch to Local Mode
                </button>
                <button
                  type="button"
                  className="btn btn-cyan btn-sm"
                  onClick={onPushLocalToCloud}
                >
                  <Upload size={14} /> Upload Local Data to Cloud
                </button>
              </>
            )}
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="btn btn-primary" disabled={testing}>
              <RefreshCw size={15} className={testing ? 'spin' : ''} />
              {testing ? 'Connecting...' : 'Save & Connect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
