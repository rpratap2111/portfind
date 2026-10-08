import React, { useState } from 'react';
import { Copy, Check, Info, Terminal } from 'lucide-react';
import { WindowsIcon, AppleIcon, LinuxIcon, GoIcon } from './Icons';

const TABS = [
  {
    id: 'win',
    label: 'Windows (PowerShell)',
    icon: WindowsIcon,
    color: '#0078D6',
    command: 'irm https://raw.githubusercontent.com/rpratap2111/portfind/main/install.ps1 | iex',
    note: 'Installs both the terminal UI (portfind) and the notification-area tray icon (portfind-tray).'
  },
  {
    id: 'mac',
    label: 'macOS (Terminal)',
    icon: AppleIcon,
    color: 'var(--text-primary)',
    command: 'curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | bash',
    note: 'Universal binary: supports Apple Silicon (M1/M2/M3/M4) and Intel Macs. Configures ~/.zshrc automatically.'
  },
  {
    id: 'linux',
    label: 'Linux (Bash)',
    icon: LinuxIcon,
    color: '#FCC624',
    command: 'curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | bash',
    note: 'Requires 64-bit Linux (x86_64 or arm64). No root permissions needed.'
  },
  {
    id: 'go',
    label: 'Go Install',
    icon: GoIcon,
    color: '#00ADD8',
    command: 'go install github.com/rpratap2111/portfind/cmd/portfind@latest',
    note: 'Compiles directly to your $GOPATH/bin using Go 1.22+.'
  },
  {
    id: 'source',
    label: 'Build from Source',
    icon: Terminal,
    color: '#a855f7',
    command: 'git clone https://github.com/rpratap2111/portfind.git && cd portfind && go build ./cmd/portfind',
    note: 'Zero CGO dependencies — pure Go cross-compilable binary.'
  }
];

export default function InstallTabs() {
  const [activeTab, setActiveTab] = useState('win');
  const [copied, setCopied] = useState(false);

  const current = TABS.find((t) => t.id === activeTab) || TABS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="install-card" id="install-tabs-card">
      <div className="install-tabs" role="tablist">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              id={`tab-btn-${tab.id}`}
              className={`install-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab.id);
                setCopied(false);
              }}
            >
              <Icon size={19} style={{ color: isActive ? tab.color : 'inherit', opacity: isActive ? 1 : 0.75 }} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="install-command-row">
        <span style={{ userSelect: 'all', wordBreak: 'break-all' }}>{current.command}</span>
        <button
          className={`copy-button ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
          id="install-copy-btn"
          aria-label="Copy install command"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.65rem 1.25rem',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
          background: 'var(--bg-card)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <Info size={14} color="var(--brand-cyan)" style={{ flexShrink: 0 }} />
        <span>{current.note}</span>
      </div>
    </div>
  );
}
