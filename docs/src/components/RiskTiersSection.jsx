import React from 'react';
import { ShieldCheck, AlertCircle, ShieldAlert, CheckCircle2, XCircle } from 'lucide-react';

const TIERS = [
  {
    tier: 'LOW',
    title: 'Low Risk — Safe Dev Tools',
    icon: ShieldCheck,
    color: 'var(--risk-low)',
    border: 'var(--risk-low-border)',
    bg: 'var(--risk-low-bg)',
    summary: 'Safe to stop anytime during typical dev work.',
    processes: ['node', 'vite', 'next', 'python', 'uvicorn', 'flask', 'go', 'cargo run', 'ruby'],
    action: 'Terminated immediately on confirmation. Zero confirmation delay.',
    safeguard: 'Prevents collision when your previous dev server crashed or left a zombie socket.'
  },
  {
    tier: 'MEDIUM',
    title: 'Medium Risk — Databases & Daemons',
    icon: AlertCircle,
    color: 'var(--risk-med)',
    border: 'var(--risk-med-border)',
    bg: 'var(--risk-med-bg)',
    summary: 'Local databases and background developer services.',
    processes: ['postgres', 'mysqld', 'mongod', 'redis-server', 'docker-proxy', 'Code / IDE'],
    action: 'Requires explicit confirmation. Displays uptime, full command line, and working directory.',
    safeguard: 'Protects from accidentally wiping uncommitted transactions or closing your active editor.'
  },
  {
    tier: 'HIGH',
    title: 'High Risk — Core System & SSH',
    icon: ShieldAlert,
    color: 'var(--risk-high)',
    border: 'var(--risk-high-border)',
    bg: 'var(--risk-high-bg)',
    summary: 'Critical system daemons and remote connectivity.',
    processes: ['sshd', 'systemd', 'systemd-resolved', 'lsass.exe', 'wininit.exe', 'csrss.exe', 'services.exe'],
    action: 'Strictly Refused. Termination is blocked in code.',
    safeguard: 'Guarantees you will never lock yourself out of a remote server or trigger a Windows Blue Screen (BSOD).'
  }
];

export default function RiskTiersSection() {
  return (
    <div className="risk-grid" id="risk-tiers-grid">
      {TIERS.map((t) => {
        const Icon = t.icon;
        return (
          <div key={t.tier} className={`risk-card ${t.tier.toLowerCase()}`}>
            <div className="risk-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Icon size={20} color={t.color} />
                <span style={{ fontWeight: 800, fontSize: '1.1rem', color: t.color }}>
                  {t.tier} RISK
                </span>
              </div>
              <span className={`badge-risk ${t.tier.toLowerCase()}`}>{t.processes.length} Examples</span>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: '0.5rem' }}>
              {t.title}
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem', minHeight: '40px' }}>
              {t.summary}
            </p>

            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                Typical Processes:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {t.processes.map((p) => (
                  <code
                    key={p}
                    style={{
                      fontSize: '0.74rem',
                      background: 'var(--bg-secondary)',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {p}
                  </code>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: '0.75rem',
                background: 'var(--bg-secondary)',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.8rem',
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                Safety Behavior:
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                {t.action}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
