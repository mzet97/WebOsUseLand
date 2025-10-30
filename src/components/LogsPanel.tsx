import React from 'react';

export default function LogsPanel({ logs }: { logs: string[] }) {
  return (
    <div className="meta" style={{ marginTop: 8 }}>
      <b>Console de sistema</b>
      <div style={{ maxHeight: 160, overflow: 'auto', background: '#0b0d11', border: '1px solid #1f2430', borderRadius: 6, padding: 8 }}>
        {logs.length === 0 ? (
          <div style={{ color: '#9ca3af' }}>Sem logs ainda.</div>
        ) : (
          <pre style={{ margin: 0 }}>{logs.join('\n')}</pre>
        )}
      </div>
    </div>
  );
}