import React from 'react';
import { Check, X } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    feature: 'Port, PID, Process Name',
    traditional: true,
    portfind: true,
    highlight: false,
  },
  {
    feature: 'Project Context (package.json, Cargo.toml, go.mod, Git)',
    traditional: false,
    portfind: true,
    highlight: true,
  },
  {
    feature: 'Full Command Line inspection (node server.js vs just node.exe)',
    traditional: false,
    portfind: true,
    highlight: true,
  },
  {
    feature: 'Process Uptime & Age calculation',
    traditional: false,
    portfind: true,
    highlight: false,
  },
  {
    feature: 'Risk Tiers (LOW / MEDIUM / HIGH with safeguards)',
    traditional: false,
    portfind: true,
    highlight: true,
  },
  {
    feature: 'Safe Pinning (pidfd / OS handles preventing recycled PID accidents)',
    traditional: false,
    portfind: true,
    highlight: true,
  },
  {
    feature: 'Port-Fight Loop Detection (detects nodemon & supervisor respawns)',
    traditional: false,
    portfind: true,
    highlight: true,
  },
  {
    feature: 'Docker container identification & graceful container stops',
    traditional: false,
    portfind: true,
    highlight: false,
  },
  {
    feature: 'Persistent History (SQLite audit trail of freed ports)',
    traditional: false,
    portfind: true,
    highlight: false,
  },
  {
    feature: 'Windows Notification Tray quick actions',
    traditional: false,
    portfind: true,
    highlight: false,
  },
];

export default function ComparisonTable() {
  return (
    <div className="comparison-card" id="comparison-table-card">
      <table className="comp-table">
        <thead>
          <tr>
            <th style={{ width: '50%' }}>Feature / Capability</th>
            <th style={{ width: '25%', textAlign: 'center' }}>Typical Port Killers</th>
            <th
              style={{
                width: '25%',
                textAlign: 'center',
                color: 'var(--brand-cyan)',
                background: 'rgba(0, 173, 216, 0.08)',
              }}
            >
              portfind
            </th>
          </tr>
        </thead>
        <tbody>
          {COMPARISON_ROWS.map((row, idx) => (
            <tr
              key={idx}
              style={{
                background: row.highlight ? 'rgba(0, 173, 216, 0.03)' : 'transparent',
              }}
            >
              <td style={{ fontWeight: row.highlight ? 600 : 400 }}>
                {row.feature}
              </td>
              <td style={{ textAlign: 'center' }}>
                {row.traditional ? (
                  <Check size={18} className="check-icon" style={{ margin: '0 auto' }} />
                ) : (
                  <X size={18} className="cross-icon" style={{ margin: '0 auto' }} />
                )}
              </td>
              <td
                style={{
                  textAlign: 'center',
                  background: 'rgba(0, 173, 216, 0.04)',
                }}
              >
                <Check
                  size={19}
                  className="check-icon"
                  style={{ color: 'var(--brand-cyan)', margin: '0 auto' }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
