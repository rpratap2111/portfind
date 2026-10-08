import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import InstallTabs from './components/InstallTabs';
import TerminalSimulator from './components/TerminalSimulator';
import ComparisonTable from './components/ComparisonTable';
import RiskTiersSection from './components/RiskTiersSection';
import CodeBlock from './components/CodeBlock';
import SearchModal from './components/SearchModal';
import { WindowsIcon, AppleIcon, LinuxIcon } from './components/Icons';
import { guides } from './guides/guides.js';
import {
  Sparkles,
  ShieldCheck,
  FolderGit2,
  RefreshCw,
  Container,
  Database,
  Terminal,
  ExternalLink,
  ChevronRight,
  Cpu,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Info
} from 'lucide-react';

export default function App() {
  // The page is pre-rendered with the dark theme, so the first render must be
  // dark too or hydration won't match. index.html already applied the saved
  // theme to <html> before paint; pick it up after mounting.
  const [theme, setTheme] = useState('dark');
  const [themeLoaded, setThemeLoaded] = useState(false);
  useEffect(() => {
    const saved = document.documentElement.getAttribute('data-theme');
    if (saved === 'light' || saved === 'dark') setTheme(saved);
    setThemeLoaded(true);
  }, []);
  const [activeSection, setActiveSection] = useState('overview');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [version, setVersion] = useState('v1.5.0');

  // Fetch real-time latest release version from GitHub API
  useEffect(() => {
    fetch('https://api.github.com/repos/rpratap2111/portfind/releases/latest')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.tag_name) {
          setVersion(data.tag_name);
        }
      })
      .catch(() => {});
  }, []);

  // Apply theme to html root
  useEffect(() => {
    if (!themeLoaded) return; // don't overwrite the saved theme with the default
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('portfind-theme', theme);
  }, [theme, themeLoaded]);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Scroll spy to update active section in sidebar
  useEffect(() => {
    const sections = [
      'overview',
      'installation',
      'why-portfind',
      'simulator',
      'risk-tiers',
      'provenance',
      'port-fights',
      'docker',
      'history',
      'json-scripting',
      'scripting-recipes',
      'keybindings',
      'limitations',
      'guides'
    ];

    const handleScroll = () => {
      const scrollPos = window.scrollY + 120;
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSelectSection = (id) => {
    setActiveSection(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="app-container">
      {/* Top Navbar */}
      <Navbar
        onOpenSearch={() => setSearchOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        version={version}
      />

      <div className="main-layout">
        {/* Sticky Sidebar */}
        <Sidebar
          activeId={activeSection}
          onSelectSection={handleSelectSection}
          isOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
        />

        {/* Documentation Content */}
        <main className="docs-content" id="main-content">
          {/* HERO SECTION */}
          <section id="overview" className="hero-section">
            <a
              href="https://github.com/rpratap2111/portfind/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="hero-pill-badge"
              title="View latest GitHub release"
              style={{ textDecoration: 'none' }}
            >
              <Sparkles size={14} />
              <span>{version} Released • Smart Cross-Platform Port &amp; Process Manager</span>
            </a>

            <h1 className="hero-title">Know what you're killing.</h1>
            <p className="hero-subtitle">
              Traditional port killers only show you a raw PID. <strong>portfind</strong> inspects the process to
              reveal <strong>which project</strong> it belongs to, its risk tier, command line, and whether a
              supervisor loop is keeping it alive.
            </p>

            {/* Quick Install Tabs */}
            <InstallTabs />

            {/* 4 Feature highlight cards */}
            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-icon-box">
                  <FolderGit2 size={22} />
                </div>
                <h2 className="feature-title">Project Awareness</h2>
                <p className="feature-desc">
                  Scans <code>package.json</code>, <code>Cargo.toml</code>, <code>go.mod</code>, or Git roots so you immediately know which codebase started the service.
                </p>
              </div>

              <div className="feature-card">
                <div className="feature-icon-box">
                  <ShieldCheck size={22} />
                </div>
                <h2 className="feature-title">Risk Tiers</h2>
                <p className="feature-desc">
                  Categorizes processes as <strong>LOW</strong>, <strong>MEDIUM</strong>, or <strong>HIGH</strong> risk. Crucial system daemons and SSH sessions are strictly protected.
                </p>
              </div>

              <div className="feature-card">
                <div className="feature-icon-box">
                  <RefreshCw size={22} />
                </div>
                <h2 className="feature-title">Port-Fight Radar</h2>
                <p className="feature-desc">
                  Detects when nodemon, pm2, or container supervisors respawn a process on the same port, warning you before entering an endless kill loop.
                </p>
              </div>

              <div className="feature-card">
                <div className="feature-icon-box">
                  <Container size={22} />
                </div>
                <h2 className="feature-title">Docker &amp; Containers</h2>
                <p className="feature-desc">
                  Distinguishes containerized services from host processes. Stops the Docker container safely rather than killing the Docker proxy PID.
                </p>
              </div>
            </div>
          </section>

          {/* INTERACTIVE SIMULATOR */}
          <section id="simulator" className="doc-section">
            <span className="section-tag">Interactive Playground</span>
            <h2 className="section-title">Live Portfind Simulator</h2>
            <p className="section-description">
              Try out Portfind directly in your browser. Switch between the interactive <strong>Terminal TUI</strong>,
              the raw <strong>CLI --json</strong> stream, and the <strong>Windows Notification Tray</strong> view:
            </p>

            <TerminalSimulator version={version} />
          </section>

          {/* WHY PORTFIND? */}
          <section id="why-portfind" className="doc-section">
            <span className="section-tag">Comparison</span>
            <h2 className="section-title">Why portfind?</h2>
            <p className="section-description">
              Tools like <code>netstat</code>, <code>fuser</code>, <code>pik</code>, or <code>PortSlayer</code> only answer one question: <em>which process is on port 3000?</em>
              Portfind answers: <strong>"What exactly am I about to kill, and is it safe?"</strong>
            </p>

            <ComparisonTable />
          </section>

          {/* INSTALLATION */}
          <section id="installation" className="doc-section">
            <span className="section-tag">Setup</span>
            <h2 className="section-title">Installation Guide</h2>
            <p className="section-description">
              Portfind is distributed as a single standalone binary with zero dependencies. Available for 64-bit Windows and Linux.
            </p>

            <h3 style={{ fontSize: '1.25rem', margin: '1.5rem 0 0.5rem' }}>Windows Installation</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              Run this in PowerShell to install both the terminal UI (<code>portfind</code>) and the notification tray icon (<code>portfind-tray</code>):
            </p>
            <CodeBlock
              title="PowerShell (Run as User or Admin)"
              code="irm https://raw.githubusercontent.com/rpratap2111/portfind/main/install.ps1 | iex"
              language="powershell"
              idPrefix="install-win-code"
            />

            <h3 style={{ fontSize: '1.25rem', margin: '2rem 0 0.5rem' }}>macOS Installation</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              Universal binary for Apple Silicon (M1/M2/M3/M4) and Intel (x86_64). Automatically configures <code>~/.zshrc</code>:
            </p>
            <CodeBlock
              title="Terminal (Zsh / Bash)"
              code="curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | bash"
              language="bash"
              idPrefix="install-mac-code"
            />

            <h3 style={{ fontSize: '1.25rem', margin: '2rem 0 0.5rem' }}>Linux Installation</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              Requires 64-bit Linux (x86_64 or arm64); works on any distro without root:
            </p>
            <CodeBlock
              title="Bash"
              code="curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | bash"
              language="bash"
              idPrefix="install-linux-code"
            />

            <h3 style={{ fontSize: '1.25rem', margin: '2rem 0 0.5rem' }}>Go Install (Cross-Platform)</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              If you have Go 1.22+ installed, you can build from the official module:
            </p>
            <CodeBlock
              title="Terminal"
              code="go install github.com/rpratap2111/portfind/cmd/portfind@latest"
              language="bash"
              idPrefix="install-go-code"
            />

            <h3 style={{ fontSize: '1.25rem', margin: '2rem 0 0.5rem' }}>Uninstallation</h3>
            <p style={{ marginBottom: '0.75rem' }}>
              To cleanly uninstall Portfind and remove PATH entries:
            </p>
            <CodeBlock
              title="Windows"
              code="irm https://raw.githubusercontent.com/rpratap2111/portfind/main/uninstall.ps1 | iex"
              language="powershell"
              idPrefix="uninstall-win-code"
            />
            <CodeBlock
              title="macOS & Linux"
              code="curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/uninstall.sh | bash"
              language="bash"
              idPrefix="uninstall-linux-code"
            />
          </section>

          {/* RISK TIERS */}
          <section id="risk-tiers" className="doc-section">
            <span className="section-tag">Safety System</span>
            <h2 className="section-title">Risk Tiers Guide</h2>
            <p className="section-description">
              Before stopping any process, Portfind assigns a risk rating to prevent accidental downtime and accidental machine lockouts:
            </p>

            <RiskTiersSection />
          </section>

          {/* PROJECT AWARENESS */}
          <section id="provenance" className="doc-section">
            <span className="section-tag">Context Engine</span>
            <h2 className="section-title">Project Awareness (Provenance)</h2>
            <p className="section-description">
              When <code>node</code> is listening on port 3000, is it your documentation server, your main API, or a colleague's background task?
            </p>
            <div
              style={{
                background: 'var(--bg-secondary)',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                marginBottom: '1.25rem',
              }}
            >
              <p style={{ marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                Portfind climbs the process's working directory tree looking for project identity files:
              </p>
              <ul style={{ paddingLeft: '1.5rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                <li><code>package.json</code> → Reads the <code>"name"</code> field for Node / JavaScript / TypeScript apps</li>
                <li><code>Cargo.toml</code> → Reads the <code>[package].name</code> for Rust projects</li>
                <li><code>go.mod</code> → Resolves the Go module path</li>
                <li><code>pyproject.toml</code> / <code>requirements.txt</code> → Resolves Python project directory</li>
                <li><code>.git</code> repository root → Falls back to the enclosing repository folder name</li>
              </ul>
            </div>
          </section>

          {/* PORT FIGHTS */}
          <section id="port-fights" className="doc-section">
            <span className="section-tag">Loop Detection</span>
            <h2 className="section-title">Port-Fight Detection</h2>
            <p className="section-description">
              Ever killed a process on port 3000 only to have another process immediately grab port 3000 one second later?
            </p>
            <div
              style={{
                background: 'var(--bg-card)',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-medium)',
                marginBottom: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem' }}>
                <RefreshCw size={18} color="var(--brand-cyan)" />
                <strong style={{ color: 'var(--text-primary)' }}>How it works:</strong>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Portfind keeps an in-memory sliding window of port events. If a port is killed <strong>3 times within 15 minutes</strong>, a warning badge appears next to the search box informing you that an auto-restarting supervisor (like <code>nodemon</code>, <code>pm2</code>, or <code>docker-compose</code>) is active.
              </p>
            </div>
          </section>

          {/* DOCKER SUPPORT */}
          <section id="docker" className="doc-section">
            <span className="section-tag">Containers</span>
            <h2 className="section-title">Docker &amp; Container Awareness</h2>
            <p className="section-description">
              On systems running Docker, port forwarding often creates a <code>docker-proxy</code> process on the host. Killing that PID can leave Docker's daemon in an inconsistent state.
            </p>
            <div
              style={{
                background: 'var(--bg-secondary)',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                When Portfind inspects a listening port, it matches the port against the Docker socket. If the port is published by a container:
              </p>
              <ul style={{ paddingLeft: '1.5rem', marginTop: '0.5rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                <li>It displays the <strong>Container Name</strong> and <strong>Image tag</strong> (e.g. <code>postgres:16</code>).</li>
                <li>Pressing kill invokes <code>docker stop</code> directly on the container, gracefully letting the database or containerized service flush to disk.</li>
              </ul>
            </div>
          </section>

          {/* PERSISTENT HISTORY */}
          <section id="history" className="doc-section">
            <span className="section-tag">Audit Trail</span>
            <h2 className="section-title">Persistent History (SQLite)</h2>
            <p className="section-description">
              Every port freed or terminated through Portfind (either via Terminal or Tray) is logged into an embedded SQLite database.
            </p>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1rem',
                margin: '1rem 0',
              }}
            >
              <div
                style={{
                  background: 'var(--bg-secondary)',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.45rem' }}>
                  <WindowsIcon size={22} style={{ color: '#0078D6' }} />
                  <span>Windows Storage Path</span>
                </div>
                <code style={{ fontSize: '0.82rem', color: 'var(--text-code)' }}>
                  %LOCALAPPDATA%\portfind\history.db
                </code>
              </div>

              <div
                style={{
                  background: 'var(--bg-secondary)',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.45rem' }}>
                  <AppleIcon size={22} style={{ color: 'var(--text-primary)' }} />
                  <span>macOS Storage Path</span>
                </div>
                <code style={{ fontSize: '0.82rem', color: 'var(--text-code)' }}>
                  ~/Library/Caches/portfind/history.db
                </code>
              </div>

              <div
                style={{
                  background: 'var(--bg-secondary)',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.45rem' }}>
                  <LinuxIcon size={22} style={{ color: '#FCC624' }} />
                  <span>Linux Storage Path</span>
                </div>
                <code style={{ fontSize: '0.82rem', color: 'var(--text-code)' }}>
                  ~/.cache/portfind/history.db
                </code>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Press <code>Tab</code> inside the terminal UI to view your history log at any time.
            </p>
          </section>

          {/* JSON SCRIPTING */}
          <section id="json-scripting" className="doc-section">
            <span className="section-tag">Automation</span>
            <h2 className="section-title">Scripting with --json</h2>
            <p className="section-description">
              <code>portfind --json</code> prints every listening port as JSON and exits immediately with code 0, without launching any UI or history store.
            </p>

            <CodeBlock
              title="Example JSON Output"
              language="json"
              code={`{
  "ports": [
    {
      "port": 3000,
      "pid": 14208,
      "process": "node",
      "project": "my-web-app",
      "age_seconds": 840,
      "risk": "LOW",
      "command": "node server.js",
      "parent_pid": 1204,
      "parent_process": "cmd",
      "container_id": null,
      "image": null
    }
  ],
  "warnings": []
}`}
              idPrefix="json-sample-block"
            />
          </section>

          {/* SCRIPTING RECIPES */}
          <section id="scripting-recipes" className="doc-section">
            <span className="section-tag">Cookbook</span>
            <h2 className="section-title">PowerShell &amp; jq Recipes</h2>
            <p className="section-description">
              Copy-pasteable one-liners to integrate Portfind into build scripts and automated workflows.
            </p>

            <h3 style={{ fontSize: '1.15rem', margin: '1.25rem 0 0.5rem' }}>PowerShell: Find all dev servers with a project name</h3>
            <CodeBlock
              title="PowerShell"
              language="powershell"
              code="(portfind --json | ConvertFrom-Json).ports | Where-Object project | Format-Table port, process, project"
              idPrefix="recipe-ps-project"
            />

            <h3 style={{ fontSize: '1.15rem', margin: '1.5rem 0 0.5rem' }}>Bash / jq: Filter ports by LOW risk tier</h3>
            <CodeBlock
              title="Bash + jq"
              language="bash"
              code={`portfind --json | jq '.ports[] | select(.risk == "LOW") | {port, process, project}'`}
              idPrefix="recipe-jq-low"
            />

            <h3 style={{ fontSize: '1.15rem', margin: '1.5rem 0 0.5rem' }}>PowerShell: Check if port 3000 is occupied</h3>
            <CodeBlock
              title="PowerShell"
              language="powershell"
              code="(portfind --json | ConvertFrom-Json).ports | Where-Object port -eq 3000"
              idPrefix="recipe-ps-3000"
            />
          </section>

          {/* KEYBINDINGS */}
          <section id="keybindings" className="doc-section">
            <span className="section-tag">Quick Reference</span>
            <h2 className="section-title">TUI Keybindings</h2>
            <p className="section-description">
              Every key you type goes into the live search box, so all controls live on non-typing keys:
            </p>

            <div className="comparison-card">
              <table className="comp-table">
                <thead>
                  <tr>
                    <th>Key</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>↑</code> / <code>↓</code></td>
                    <td>Navigate listening port entries</td>
                  </tr>
                  <tr>
                    <td><code>Enter</code></td>
                    <td>Kill the highlighted process (with confirmation prompt)</td>
                  </tr>
                  <tr>
                    <td><code>Tab</code></td>
                    <td>Switch between Active Ports and SQLite History view</td>
                  </tr>
                  <tr>
                    <td><code>Ctrl + W</code></td>
                    <td>Open the Warnings view (permission issues / access denied details)</td>
                  </tr>
                  <tr>
                    <td><code>Esc</code></td>
                    <td>Clear search box or close subviews</td>
                  </tr>
                  <tr>
                    <td><code>Ctrl + C</code></td>
                    <td>Quit Portfind</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* LIMITATIONS */}
          <section id="limitations" className="doc-section">
            <span className="section-tag">Specifications</span>
            <h2 className="section-title">Platform &amp; Limitations</h2>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                fontSize: '0.92rem',
                color: 'var(--text-secondary)',
              }}
            >
              <div
                style={{
                  padding: '1rem',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>Windows, macOS &amp; Linux supported:</strong> Native cross-platform terminal UI for Windows, Linux, and macOS (universal Apple Silicon and Intel). The companion Notification Tray app is Windows-only; on macOS and Linux use the interactive Terminal UI (<code>portfind</code>).
              </div>

              <div
                style={{
                  padding: '1rem',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>Elevated processes &amp; permissions:</strong>
                <p style={{ marginTop: '0.4rem' }}>
                  On Windows, inspecting services owned by other users or elevated admins requires running Portfind as administrator.
                  On macOS and Linux, run <code>sudo portfind</code> to inspect sockets owned by <code>root</code> or system daemons.
                </p>
              </div>

              <div
                style={{
                  padding: '1rem',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>TCP Listeners only:</strong> UDP listeners are not displayed since UDP sockets are connectionless and do not hold exclusive binds in the same manner.
              </div>
            </div>
          </section>

          {/* GUIDES */}
          <section id="guides" className="doc-section">
            <span className="section-tag">Troubleshooting</span>
            <h2 className="section-title">Port Troubleshooting Guides</h2>
            <p style={{ marginBottom: '1.25rem' }}>
              Step-by-step fixes for "port already in use" errors, with and without portfind.{' '}
              <a href="/guides/">All guides</a>
            </p>
            <div className="guide-grid">
              {guides.map((g) => (
                <a key={g.slug} className="guide-card" href={`/guides/${g.slug}/`}>
                  <strong>{g.title}</strong>
                  <span>{g.description}</span>
                </a>
              ))}
            </div>
          </section>

          {/* FOOTER */}
          <footer className="docs-footer">
            <div>
              <span>Portfind • Distributed under the </span>
              <a href="https://github.com/rpratap2111/portfind/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">
                MIT License
              </a>
            </div>
            <div>
              Created with passion by{' '}
              <a href="https://github.com/rpratap2111" target="_blank" rel="noopener noreferrer">
                Rudra Pratap
              </a>
            </div>
          </footer>
        </main>
      </div>

      {/* Ctrl+K Search Palette Modal */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSelectSection}
      />
    </div>
  );
}
