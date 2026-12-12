import { useEffect, useRef, useState } from 'react';
import { Braces, ChevronRight, Monitor, RotateCcw, Search, Terminal, X } from 'lucide-react';

const ports = [
  [3000, 14208, 'node', 'storefront', 840, 'LOW', 'node server.js'],
  [5173, 9812, 'node', 'dashboard-ui', 2520, 'LOW', 'node node_modules/vite/bin/vite.js'],
  [5432, 8216, 'postgres', 'analytics', 273600, 'HIGH', 'postgres -D /var/lib/postgresql/data'],
  [8080, 4104, 'docs-web', 'docs', 18000, 'MEDIUM', 'nginx -g "daemon off;"', 'nginx:1.27'],
  [8000, 7091, 'python', 'api', 480, 'LOW', 'python -m uvicorn api:app'],
].map(([port, pid, process, project, age_seconds, risk, command, image]) => ({
  port, pid, process, project, age_seconds, risk, command, parent_pid: null, parent_process: null,
  container_id: image ? '2af90d1c7821' : null, image: image ?? null,
}));

const modes = [['tui', Terminal, 'Terminal'], ['json', Braces, 'JSON'], ['tray', Monitor, 'Windows tray']];

function age(seconds) {
  return seconds < 3600 ? seconds / 60 + 'm' : Math.floor(seconds / 3600) + 'h';
}

function ConfirmStop({ target, onCancel, onStop, tray }) {
  const dialog = useRef(null);
  const [name, setName] = useState('');
  const typed = !tray && target.risk !== 'LOW';
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog ref={dialog} className="confirm" aria-labelledby="stop-title" onCancel={onCancel}
      onKeyDown={event => {
        if (!typed && event.key.toLowerCase() === 'y') onStop(target);
        if (!typed && event.key.toLowerCase() === 'n') onCancel();
      }}>
      <form onSubmit={event => { event.preventDefault(); onStop(target); }}>
        <h3 id="stop-title">Stop {target.process} on port {target.port}?</h3>
        <p>This only affects the playground.</p>
        {typed && <label>Type <b>{target.process}</b> to confirm.
          <input autoFocus value={name} onChange={event => setName(event.target.value)} autoComplete="off" />
        </label>}
        <div>
          <button type="button" autoFocus={!typed} onClick={onCancel}>Cancel</button>
          <button className="primary" disabled={typed && name.trim() !== target.process}>Stop {target.image ? 'container' : 'process'}</button>
        </div>
      </form>
    </dialog>
  );
}

export default function TerminalSimulator() {
  const [mode, setMode] = useState('tui');
  const [active, setActive] = useState(ports);
  const [query, setQuery] = useState('');
  const [selection, select] = useState(ports[0]);
  const [target, setTarget] = useState(null);
  const [message, setMessage] = useState('');
  const matches = active.filter(p =>
    [p.port, p.pid, p.process, p.project, p.risk].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );
  const shown = mode === 'tray' ? active : matches;
  const selected = shown.includes(selection) ? selection : shown[0];

  function reset() {
    setActive(ports);
    select(ports[0]);
    setQuery('');
    setMessage('');
  }

  function stop(proc) {
    setActive(active.filter(p => p !== proc));
    setTarget(null);
    setMessage(`Stopped ${proc.process}. Port ${proc.port} is free.`);
  }

  function onKey(event) {
    if (event.key === 'Escape') setQuery('');
    if (!selected) return;
    if (event.key === 'Enter') setTarget(selected);
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const next = matches.indexOf(selected) + (event.key === 'ArrowDown' ? 1 : -1);
      select(matches[(next + matches.length) % matches.length]);
    }
  }

  return (
    <div className="terminal-window" id="simulator-container">
      <div className="terminal-header">
        <div className="window-title">
          <span className="lights" aria-hidden="true"><i /><i /><i /></span>
          portfind
        </div>
        <div className="mode-tabs" role="group" aria-label="Preview mode">
          {modes.map(([id, Icon, label]) => (
            <button key={id} aria-pressed={id === mode} onClick={() => setMode(id)} id={`sim-mode-${id}`}>
              <Icon size={16} />{label}
            </button>
          ))}
        </div>
        <button className="reset" id="sim-reset-btn" aria-label="Reset playground" title="Reset playground" onClick={reset}>
          <RotateCcw size={15} /> <span>Reset</span>
        </button>
      </div>
      {mode === 'tui' && (
        <>
          <div className="filter">
            <Search size={17} />
            <input type="search" aria-label="Filter sample ports" placeholder="Filter by port, process, or project…"
              value={query} onChange={event => setQuery(event.target.value)} onKeyDown={onKey} id="sim-search-input" />
            <span>{active.length} listening</span>
          </div>
          <table className="sim-table" aria-label="Sample processes">
            <thead><tr>
              <th>Port</th><th>PID</th><th>Process</th><th>Project</th><th>Age</th><th>Risk</th><th>Action</th>
            </tr></thead>
            <tbody>
              {matches.map(p => (
                <tr className={p === selected ? 'selected' : ''} key={p.port} onClick={() => select(p)}>
                  <td><button aria-label={`Inspect port ${p.port}`} aria-pressed={p === selected}>
                    <ChevronRight size={15} strokeWidth={3} />:{p.port}
                  </button></td>
                  <td>{p.image ? 'docker' : p.pid}</td>
                  <td>{p.process}</td>
                  <td>{p.project}</td>
                  <td>{age(p.age_seconds)}</td>
                  <td><span className={`risk ${p.risk.toLowerCase()}`}>{p.risk}</span></td>
                  <td><button className="kill" id={`kill-btn-${p.port}`} onClick={() => setTarget(p)}>
                    <X size={13} />{p.image ? 'Stop' : 'Kill'}
                  </button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {mode === 'json' && (
        <div className="json-view">
          <code>$ portfind --json</code>
          <pre>{JSON.stringify({ ports: active, warnings: [] }, null, 2)}</pre>
        </div>
      )}
      {mode === 'tray' && (
        <div className="tray">
          <p>Choose a service to preview the portfind tray menu on Windows.</p>
          <div>
            {active.map(p => (
              <button key={p.port} onClick={() => select(p)} aria-pressed={p === selected}>
                {p.process} · :{p.port} ({p.project}) <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </div>
      )}
      {mode !== 'json' && (selected ? (
        <div className="inspect">
          <div><b>:{selected.port}</b> {selected.image || 'PID ' + selected.pid} · {selected.project} · {age(selected.age_seconds)} · {selected.risk} risk</div>
          <code>{selected.command}</code>
          {mode === 'tray' && <button className="kill" onClick={() => selected.risk === 'LOW' ? stop(selected) : setTarget(selected)}>
            Stop {selected.process}
          </button>}
        </div>
      ) : (
        <p className="no-results">{active.length ? 'No matching ports.' : 'All ports are free.'}
          <button onClick={active.length ? () => setQuery('') : reset}>{active.length ? 'Clear filter' : 'Reset playground'}</button>
        </p>
      ))}
      <div className="sim-footer">
        <span role="status">{message || 'Playground · Sample data only'}</span>
        {mode === 'tui' && <span>↑ ↓ Navigate <kbd>Enter</kbd> Stop <kbd>Esc</kbd> Clear</span>}
      </div>
      {target && <ConfirmStop target={target} tray={mode === 'tray'} onCancel={() => setTarget(null)} onStop={stop} />}
    </div>
  );
}
