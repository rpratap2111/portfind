import { useEffect, useState } from 'react';
import { Download, Terminal } from 'lucide-react';
import { WindowsIcon, AppleIcon, LinuxIcon, GoIcon } from './Icons';
import CodeBlock from './CodeBlock';

const unix = 'curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | bash';
const tabs = [
  {
    id: 'win', label: 'Windows', icon: WindowsIcon, shell: 'PowerShell',
    command: 'irm https://raw.githubusercontent.com/rpratap2111/portfind/main/install.ps1 | iex',
    note: 'Installs the terminal app and Windows tray app for your user account.'
  },
  {
    id: 'mac', label: 'macOS', icon: AppleIcon, shell: 'Terminal', command: unix,
    note: 'The universal binary supports Apple silicon and Intel Macs.'
  },
  {
    id: 'linux', label: 'Linux', icon: LinuxIcon, shell: 'Bash', command: unix,
    note: 'Supports 64-bit Linux on x86 and ARM. No root access required.'
  },
  {
    id: 'go', label: 'Go', icon: GoIcon, shell: 'Terminal',
    command: 'go install github.com/rpratap2111/portfind/cmd/portfind@latest',
    note: 'Requires Go 1.26.3 or newer.'
  },
  {
    id: 'source', label: 'Source', icon: Terminal, shell: 'Terminal',
    command: 'git clone https://github.com/rpratap2111/portfind.git && cd portfind && go build ./cmd/portfind',
    note: 'Builds the terminal app from the source repository using Git and Go.'
  }
];

export default function InstallTabs() {
  const [current, setCurrent] = useState(tabs[0]);
  const [downloads, setDownloads] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/downloads', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (Number.isSafeInteger(data?.total) && data.total >= 0) setDownloads(data.total);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const count = downloads?.toLocaleString('en');
  return (
    <div className="install-card" id="install-tabs-card">
      <div className="install-toolbar">
        <div className="install-tabs" role="group" aria-label="Installation method">
          {tabs.map(tab => (
            <button key={tab.id} aria-pressed={current === tab} id={`tab-btn-${tab.id}`} onClick={() => setCurrent(tab)}>
              <tab.icon size={17} />{tab.label}
            </button>
          ))}
        </div>
        {count !== undefined && (
          <a className="install-downloads" href="https://github.com/rpratap2111/portfind/releases"
            title="Binary package downloads across all GitHub releases">
            <Download size={15} aria-hidden="true" />
            <span><strong>{count}</strong> GitHub {downloads === 1 ? 'download' : 'downloads'}</span>
          </a>
        )}
      </div>
      <CodeBlock key={current.id} title={current.shell} code={current.command} idPrefix="install" />
      <p>{current.note}</p>
    </div>
  );
}
