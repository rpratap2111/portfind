import React, { useState, useMemo } from 'react';
import {
  Terminal,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Shield,
  Container,
  Layers,
  Sparkles,
  ChevronRight,
  Info,
  Folder
} from 'lucide-react';

const INITIAL_PROCESSES = [
  {
    port: 3000,
    pid: 14208,
    process: 'node',
    project: 'ecommerce-web',
    age: '14m',
    risk: 'LOW',
    command: 'node server.js --env production',
    container: null,
    isKilled: false,
  },
  {
    port: 5173,
    pid: 9812,
    process: 'vite',
    project: 'dashboard-ui',
    age: '42m',
    risk: 'LOW',
    command: 'vite --port 5173 --host',
    container: null,
    isKilled: false,
  },
  {
    port: 5432,
    pid: 8216,
    process: 'postgres',
    project: 'analytics-backend',
    age: '3d 4h',
    risk: 'MEDIUM',
    command: 'postgres -D /var/lib/postgresql/data',
    container: null,
    isKilled: false,
  },
  {
    port: 6379,
    pid: 4104,
    process: 'redis',
    project: 'cache-service',
    age: '5d 12h',
    risk: 'LOW',
    command: 'docker-proxy :6379 -> 6379/tcp',
    container: 'redis:7-alpine',
    isKilled: false,
  },
  {
    port: 22,
    pid: 924,
    process: 'sshd',
    project: null,
    age: '18d',
    risk: 'HIGH',
    command: '/usr/sbin/sshd -D',
    container: null,
    isKilled: false,
  },
];

export default function TerminalSimulator({ version = 'v1.5.0' }) {
  const [activeMode, setActiveMode] = useState('tui'); // 'tui' | 'json' | 'tray'
  const [processes, setProcesses] = useState(INITIAL_PROCESSES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProcess, setSelectedProcess] = useState(INITIAL_PROCESSES[0]);
  const [modalTarget, setModalTarget] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  // Filtered list
  const filteredProcesses = useMemo(() => {
    if (!searchQuery.trim()) return processes;
    const q = searchQuery.toLowerCase();
    return processes.filter(
      (p) =>
        p.port.toString().includes(q) ||
        p.process.toLowerCase().includes(q) ||
        (p.project && p.project.toLowerCase().includes(q)) ||
        p.risk.toLowerCase().includes(q)
    );
  }, [processes, searchQuery]);

  const handleKill = (proc) => {
    if (proc.risk === 'HIGH') {
      setStatusMessage({
        type: 'error',
        text: `Refusing to kill ${proc.process} (PID ${proc.pid}): it is a protected high-risk service (SSH).`,
      });
      return;
    }

    if (proc.risk === 'MEDIUM') {
      setModalTarget(proc);
      return;
    }

    // LOW risk: immediate safe termination
    executeKill(proc);
  };

  const executeKill = (proc) => {
    setProcesses((prev) =>
      prev.map((item) => (item.port === proc.port ? { ...item, isKilled: true } : item))
    );
    setModalTarget(null);
    setStatusMessage({
      type: 'success',
      text: proc.container
        ? `Stopped Docker container ${proc.container} on port :${proc.port}`
        : `Successfully terminated ${proc.process} (PID ${proc.pid}) on port :${proc.port}`,
    });
  };

  const handleReset = () => {
    setProcesses(INITIAL_PROCESSES);
    setSelectedProcess(INITIAL_PROCESSES[0]);
    setStatusMessage(null);
    setModalTarget(null);
    setSearchQuery('');
  };

  const jsonRepresentation = useMemo(() => {
    const active = processes.filter((p) => !p.isKilled);
    return JSON.stringify(
      {
        ports: active.map((p) => ({
          port: p.port,
          pid: p.pid,
          process: p.process,
          project: p.project,
          risk: p.risk,
          command: p.command,
          container: p.container,
        })),
        warnings: [],
      },
      null,
      2
    );
  }, [processes]);

  return (
    <div className="terminal-window" id="simulator-container">
      {/* Terminal Header */}
      <div className="terminal-header">
        <div className="terminal-dots">
          <span className="dot red" />
          <span className="dot yellow" />
          <span className="dot green" />
          <span
            style={{
              marginLeft: '0.65rem',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {`portfind ${version} interactive preview`}
          </span>
        </div>

        <div className="terminal-mode-tabs">
          <button
            className={`terminal-tab-btn ${activeMode === 'tui' ? 'active' : ''}`}
            onClick={() => setActiveMode('tui')}
            id="sim-mode-tui"
          >
            Terminal TUI
          </button>
          <button
            className={`terminal-tab-btn ${activeMode === 'json' ? 'active' : ''}`}
            onClick={() => setActiveMode('json')}
            id="sim-mode-json"
          >
            CLI --json
          </button>
          <button
            className={`terminal-tab-btn ${activeMode === 'tray' ? 'active' : ''}`}
            onClick={() => setActiveMode('tray')}
            id="sim-mode-tray"
          >
            Windows Tray
          </button>
        </div>
      </div>

      {/* Terminal Body */}
      <div className="terminal-body">
        {activeMode === 'tui' && (
          <div>
            {/* TUI Search Box */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                background: '#161b22',
                border: '1px solid #30363d',
                borderRadius: '6px',
                padding: '0.5rem 0.85rem',
                marginBottom: '1rem',
              }}
            >
              <Search size={15} color="#58a6ff" />
              <input
                type="text"
                placeholder="Type to filter by port, process, or project name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                id="sim-search-input"
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#f0f6fc',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.85rem',
                  width: '100%',
                }}
              />
              <button
                onClick={handleReset}
                id="sim-reset-btn"
                title="Reset simulation"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#8b949e',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <RotateCcw size={14} />
              </button>
            </div>

            {/* Status Alert if any */}
            {statusMessage && (
              <div
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '6px',
                  marginBottom: '1rem',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  background:
                    statusMessage.type === 'error'
                      ? 'rgba(239, 68, 68, 0.15)'
                      : 'rgba(16, 185, 129, 0.15)',
                  border: `1px solid ${
                    statusMessage.type === 'error' ? 'var(--risk-high)' : 'var(--risk-low)'
                  }`,
                  color: statusMessage.type === 'error' ? '#fca5a5' : '#86efac',
                }}
              >
                {statusMessage.type === 'error' ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {/* Ports Table */}
            <table className="sim-table">
              <thead>
                <tr>
                  <th>Port</th>
                  <th>PID</th>
                  <th>Process</th>
                  <th>Project Context</th>
                  <th>Uptime</th>
                  <th>Risk Tier</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredProcesses.map((proc) => {
                  const isSelected = selectedProcess?.port === proc.port;
                  return (
                    <tr
                      key={proc.port}
                      className={`sim-row ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedProcess(proc)}
                      style={{
                        opacity: proc.isKilled ? 0.35 : 1,
                        textDecoration: proc.isKilled ? 'line-through' : 'none',
                      }}
                    >
                      <td style={{ color: '#58a6ff', fontWeight: 'bold' }}>:{proc.port}</td>
                      <td style={{ color: '#8b949e' }}>{proc.pid}</td>
                      <td>
                        <span style={{ color: '#f0f6fc', fontWeight: 600 }}>{proc.process}</span>
                        {proc.container && (
                          <span
                            style={{
                              marginLeft: '0.45rem',
                              fontSize: '0.72rem',
                              padding: '0.1rem 0.35rem',
                              borderRadius: '4px',
                              background: '#1f242c',
                              color: '#38bdf8',
                              border: '1px solid #38bdf833',
                            }}
                          >
                            docker: {proc.container}
                          </span>
                        )}
                      </td>
                      <td style={{ color: proc.project ? '#7ee787' : '#8b949e' }}>
                        {proc.project ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Folder size={12} color="#7ee787" style={{ flexShrink: 0 }} />
                            <span>{proc.project}</span>
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td style={{ color: '#8b949e' }}>{proc.age}</td>
                      <td>
                        <span className={`badge-risk ${proc.risk.toLowerCase()}`}>
                          {proc.risk}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {proc.isKilled ? (
                          <span style={{ fontSize: '0.75rem', color: '#8b949e' }}>Freed</span>
                        ) : (
                          <button
                            className="sim-kill-btn"
                            id={`kill-btn-${proc.port}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleKill(proc);
                            }}
                          >
                            Kill
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Inspection drawer for selected process */}
            {selectedProcess && !selectedProcess.isKilled && (
              <div
                style={{
                  marginTop: '1.25rem',
                  padding: '1rem 1.25rem',
                  background: '#161b22',
                  borderRadius: '8px',
                  border: '1px solid #30363d',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Search size={14} color="#58a6ff" />
                    <span style={{ color: '#58a6ff', fontWeight: 600, fontSize: '0.85rem' }}>
                      Process Details (: {selectedProcess.port})
                    </span>
                  </div>
                  <span style={{ color: '#8b949e', fontSize: '0.75rem' }}>
                    PID {selectedProcess.pid}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#8b949e', marginBottom: '0.25rem' }}>
                  <strong style={{ color: '#c9d1d9' }}>Command line:</strong>{' '}
                  <code style={{ color: '#79c0ff' }}>{selectedProcess.command}</code>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#8b949e' }}>
                  <strong style={{ color: '#c9d1d9' }}>Why {selectedProcess.risk} risk:</strong>{' '}
                  {selectedProcess.risk === 'LOW' &&
                    'Identified as a development service or web server. Safe to terminate without affecting system operations.'}
                  {selectedProcess.risk === 'MEDIUM' &&
                    'Running database daemon or background process. Killing may cause unsaved database transactions to abort.'}
                  {selectedProcess.risk === 'HIGH' &&
                    'Critical infrastructure or remote access daemon (SSH). Termination is refused to protect remote shell access.'}
                </div>
              </div>
            )}

            {/* Medium Risk Confirmation Modal */}
            {modalTarget && (
              <div className="sim-modal-overlay">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    color: '#f59e0b',
                    fontWeight: 700,
                    marginBottom: '0.5rem',
                  }}
                >
                  <AlertTriangle size={18} />
                  <span>Confirm Termination — MEDIUM Risk Process</span>
                </div>
                <p style={{ color: '#c9d1d9', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                  <strong>{modalTarget.process}</strong> (PID {modalTarget.pid}) has been active for{' '}
                  <strong>{modalTarget.age}</strong> on port <strong>:{modalTarget.port}</strong>.
                  Are you certain you want to stop it?
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => setModalTarget(null)}
                    style={{
                      background: '#21262d',
                      border: '1px solid #30363d',
                      color: '#c9d1d9',
                      padding: '0.35rem 0.85rem',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => executeKill(modalTarget)}
                    style={{
                      background: '#d97706',
                      border: 'none',
                      color: '#fff',
                      padding: '0.35rem 0.85rem',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Confirm Kill
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeMode === 'json' && (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.75rem',
                color: '#8b949e',
                fontSize: '0.8rem',
              }}
            >
              <span>Command: <code>portfind --json</code></span>
              <span>Zero-overhead clean JSON stream for scripts</span>
            </div>
            <pre
              style={{
                background: '#161b22',
                padding: '1rem',
                borderRadius: '6px',
                border: '1px solid #30363d',
                color: '#79c0ff',
                maxHeight: '340px',
                overflowY: 'auto',
                fontSize: '0.82rem',
              }}
            >
              {jsonRepresentation}
            </pre>
          </div>
        )}

        {activeMode === 'tray' && (
          <div style={{ padding: '1rem' }}>
            <p style={{ color: '#8b949e', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              On Windows, <code>portfind-tray</code> resides unobtrusively in your notification area.
              Clicking the icon reveals immediate listening dev ports and 1-click safe kill actions:
            </p>

            <div
              style={{
                maxWidth: '320px',
                margin: '0 auto',
                background: '#1c2128',
                border: '1px solid #444c56',
                borderRadius: '8px',
                boxShadow: '0 12px 28px rgba(0,0,0,0.5)',
                overflow: 'hidden',
                fontFamily: 'var(--font-sans)',
              }}
            >
              <div
                style={{
                  padding: '0.65rem 0.9rem',
                  background: '#2d333b',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#adbac7',
                  borderBottom: '1px solid #444c56',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Layers size={13} color="#58a6ff" />
                  <span>portfind notification tray</span>
                </div>
                <span style={{ fontSize: '0.7rem', color: '#58a6ff' }}>Active</span>
              </div>

              <div style={{ padding: '0.4rem 0' }}>
                <div
                  style={{
                    padding: '0.5rem 0.9rem',
                    fontSize: '0.82rem',
                    color: '#adbac7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>:3000 — node (ecommerce-web)</span>
                  <ChevronRight size={13} style={{ color: '#58a6ff' }} />
                </div>
                <div
                  style={{
                    padding: '0.5rem 0.9rem',
                    fontSize: '0.82rem',
                    color: '#adbac7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>:5173 — vite (dashboard-ui)</span>
                  <ChevronRight size={13} style={{ color: '#58a6ff' }} />
                </div>
                <div
                  style={{
                    margin: '0.3rem 0',
                    borderTop: '1px solid #444c56',
                  }}
                />
                <div
                  style={{
                    padding: '0.5rem 0.9rem',
                    fontSize: '0.82rem',
                    color: '#58a6ff',
                    cursor: 'pointer',
                  }}
                >
                  Terminal UI (portfind)...
                </div>
                <div
                  style={{
                    padding: '0.5rem 0.9rem',
                    fontSize: '0.82rem',
                    color: '#adbac7',
                  }}
                >
                  Start with Windows (Enabled)
                </div>
                <div
                  style={{
                    padding: '0.5rem 0.9rem',
                    fontSize: '0.82rem',
                    color: '#f85149',
                    cursor: 'pointer',
                  }}
                >
                  Quit portfind-tray
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
