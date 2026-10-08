import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ChevronRight, Hash, Terminal } from 'lucide-react';

const SEARCH_INDEX = [
  { id: 'overview', title: 'Overview & Introduction', category: 'Getting Started', desc: 'Core philosophy and highlights of Portfind' },
  { id: 'installation', title: 'Installation Guide', category: 'Getting Started', desc: 'macOS, Windows, Linux, Go install, and source setup' },
  { id: 'why-portfind', title: 'Why portfind? (Comparison)', category: 'Getting Started', desc: 'Detailed feature comparison vs pik, netstat, etc.' },
  { id: 'simulator', title: 'Live CLI & TUI Simulator', category: 'Interactive', desc: 'Test terminal UI, JSON output, and Tray behavior' },
  { id: 'risk-tiers', title: 'Risk Tiers (LOW, MEDIUM, HIGH)', category: 'Core Concepts', desc: 'How processes are classified and safeguarded' },
  { id: 'provenance', title: 'Project Awareness (Provenance)', category: 'Core Concepts', desc: 'package.json, Cargo.toml, go.mod, and Git root resolution' },
  { id: 'port-fights', title: 'Port-Fight Loop Detection', category: 'Core Concepts', desc: 'Detecting nodemon and supervisor resurrect loops' },
  { id: 'docker', title: 'Docker Container Support', category: 'Core Concepts', desc: 'Identifying published ports and graceful container stops' },
  { id: 'history', title: 'Persistent History (SQLite)', category: 'Core Concepts', desc: 'Audit logging and freed port tracking' },
  { id: 'json-scripting', title: 'CLI Mode (--json)', category: 'Automation', desc: 'Running in scripts and CI/CD pipelines' },
  { id: 'scripting-recipes', title: 'PowerShell & jq Recipes', category: 'Automation', desc: 'Copy-paste recipes for finding & killing ports' },
  { id: 'keybindings', title: 'TUI Keybindings Reference', category: 'Reference', desc: 'Keyboard shortcuts for navigation and killing' },
  { id: 'limitations', title: 'Platform & Limitations', category: 'Reference', desc: 'Windows, macOS, Linux, permissions and known limitations' },
  { id: 'guides', title: 'Port Troubleshooting Guides', category: 'Reference', desc: 'Port already in use, EADDRINUSE, Docker port allocated, kill a process on a port' },
];

export default function SearchModal({ isOpen, onClose, onSelect }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const filtered = SEARCH_INDEX.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filtered.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % (filtered.length || 1));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      onSelect(filtered[selectedIndex].id);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="search-modal-backdrop"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      id="search-palette-backdrop"
    >
      <div className="search-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-wrapper">
          <Search size={18} color="var(--brand-cyan)" />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            placeholder="Search documentation, topics, commands..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            id="search-palette-input"
          />
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <ul className="search-results-list" id="search-palette-results">
          {filtered.length === 0 ? (
            <li
              style={{
                padding: '2rem',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
              }}
            >
              No documentation pages found for "{query}".
            </li>
          ) : (
            filtered.map((item, idx) => (
              <li
                key={item.id}
                className={`search-result-item ${selectedIndex === idx ? 'active' : ''}`}
                onClick={() => {
                  onSelect(item.id);
                  onClose();
                }}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Hash size={14} style={{ opacity: 0.7 }} />
                    <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.title}</span>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        padding: '0.1rem 0.4rem',
                        borderRadius: '4px',
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {item.category}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      marginTop: '0.2rem',
                      paddingLeft: '1.3rem',
                    }}
                  >
                    {item.desc}
                  </div>
                </div>
                <ChevronRight size={15} style={{ opacity: 0.5 }} />
              </li>
            ))
          )}
        </ul>

        <div
          style={{
            padding: '0.65rem 1.25rem',
            background: 'var(--bg-primary)',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>Use ↑ and ↓ to navigate, Enter to select</span>
          <span>Esc to exit</span>
        </div>
      </div>
    </div>
  );
}
