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
import { ArrowDown, SquareTerminal } from 'lucide-react';

export default function App() {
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

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('portfind-theme', next); } catch { /* Storage disabled */ }
  }

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
      if (!document.querySelector('dialog.confirm[open]') && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSidebarOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const sections = document.querySelectorAll('main section[id]');
    const handleScroll = () => {
      let current = 'overview';
      for (const section of sections) {
        if (section.getBoundingClientRect().top > 128) break;
        current = section.id;
      }
      setActiveSection(current);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSelectSection = id => {
    setSidebarOpen(false);
    window.location.hash = id;
    document.getElementById(id)?.scrollIntoView();
  };

  return (
    <>
      <Navbar
        onOpenSearch={() => { setSidebarOpen(false); setSearchOpen(true); }}
        onToggleTheme={toggleTheme}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
        version={version}
      />
      <main className="wrap" id="main-content">
        <section id="overview" className="hero">
          <div className="intro">
            <h1>Know what<br />you’re <span>killing.</span></h1>
            <p>Find what’s running on any port. See the project, command, and risk level before you stop a process.</p>
            <div className="hero-actions">
              <a href="#installation" className="primary"><ArrowDown size={18} />Install portfind</a>
              <a href="#simulator"><SquareTerminal size={18} />Try playground</a>
            </div>
            <ul className="platforms" aria-label="Supported platforms">
              <li><WindowsIcon size={15} />Windows</li>
              <li><AppleIcon size={17} />macOS</li>
              <li><LinuxIcon size={17} />Linux</li>
            </ul>
          </div>
          <div className="mascot">
            <img src="/portfind.png" width="1374" height="1145" fetchPriority="high" alt="An orange pixel octopus holding an Ethernet cable atop a vintage terminal" />
          </div>
        </section>

        <section id="simulator" aria-label="Interactive portfind playground">
          <TerminalSimulator />
        </section>

        <div className="main-layout">
          {sidebarOpen && <button className="scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}
          <Sidebar activeId={activeSection} isOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} />
          <div className="docs-content">
            <section id="installation" className="doc-section">
              <h2 className="section-title">Install portfind</h2>
              <p>Choose your platform and run the command in your terminal. Then type <code>portfind</code> to see which ports are in use.</p>
              <InstallTabs />
              <p>Prefer a manual install? <a href="https://github.com/rpratap2111/portfind/releases/latest">Download a binary from GitHub</a>.</p>
              <details>
                <summary>Uninstall portfind</summary>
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
              </details>
            </section>

            {/* WHY PORTFIND? */}
            <section id="why-portfind" className="doc-section">
              <h2 className="section-title">Why portfind?</h2>
              <p className="section-description">
                A PID tells you which process to stop. Portfind also shows which project started it, how long it’s been running and whether it might restart.
              </p>

              <ComparisonTable />
            </section>

            <section id="risk-tiers" className="doc-section">
              <h2 className="section-title">Risk tiers</h2>
              <p>Portfind checks the process name, its parent and any Docker image to decide which confirmation to show in the terminal.</p>
              <RiskTiersSection />
              <p>Some system processes are protected regardless of tier. For example, Portfind refuses to stop <code>sshd</code> on Linux and macOS.</p>
            </section>

            <section id="provenance" className="doc-section">
              <h2 className="section-title">Project detection</h2>
              <p>When two processes both show up as <code>node</code>, the project name can tell you which one belongs to your API. Portfind starts in the working directory and looks up the directory tree for a project file.</p>
              <dl className="reference-list">
                <div><dt>JavaScript</dt><dd>The name in <code>package.json</code></dd></div>
                <div><dt>Rust</dt><dd>The package name in <code>Cargo.toml</code></dd></div>
                <div><dt>Go</dt><dd>The module path in <code>go.mod</code></dd></div>
                <div><dt>Git</dt><dd>The repository folder serves as a fallback.</dd></div>
              </dl>
            </section>

            <section id="port-fights" className="doc-section">
              <h2 className="section-title">When a port keeps coming back</h2>
              <p>If you free the same port three times in 15 minutes, Portfind shows a warning next to the search field. Check for a supervisor such as <code>nodemon</code>, <code>pm2</code> or Docker Compose that restarts the process.</p>
            </section>

            <section id="docker" className="doc-section">
              <h2 className="section-title">Docker containers</h2>
              <p>Portfind checks published ports through the Docker socket. When it finds a match, it shows the container name and image, such as <code>postgres:16</code>.</p>
              <p>Confirming the action runs <code>docker stop</code> on the whole container. This gives services inside it time to shut down and leaves the host proxy alone.</p>
            </section>

            <section id="history" className="doc-section">
              <h2 className="section-title">Port history</h2>
              <p>Press <kbd>Tab</kbd> in the terminal to see ports freed through the terminal or Windows tray. Portfind stores this history locally in SQLite.</p>
              <dl className="reference-list">
                <div><dt>Windows</dt><dd><code>%LOCALAPPDATA%\portfind\history.db</code></dd></div>
                <div><dt>macOS</dt><dd><code>~/Library/Caches/portfind/history.db</code></dd></div>
                <div><dt>Linux</dt><dd><code>~/.cache/portfind/history.db</code></dd></div>
              </dl>
            </section>

            {/* JSON SCRIPTING */}
            <section id="json-scripting" className="doc-section">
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
              <h2 className="section-title">PowerShell and jq recipes</h2>
              <p className="section-description">
                Copy-pasteable one-liners to integrate Portfind into build scripts and automated workflows.
              </p>

              <h3 style={{ fontSize: '1.15rem', margin: '1.25rem 0 0.5rem' }}>Find servers with a project name</h3>
              <CodeBlock
                title="PowerShell"
                language="powershell"
                code="(portfind --json | ConvertFrom-Json).ports | Where-Object project | Format-Table port, process, project"
                idPrefix="recipe-ps-project"
              />

              <h3 style={{ fontSize: '1.15rem', margin: '1.5rem 0 0.5rem' }}>Filter for low-risk processes</h3>
              <CodeBlock
                title="Bash + jq"
                language="bash"
                code={`portfind --json | jq '.ports[] | select(.risk == "LOW") | {port, process, project}'`}
                idPrefix="recipe-jq-low"
              />

              <h3 style={{ fontSize: '1.15rem', margin: '1.5rem 0 0.5rem' }}>Check port 3000</h3>
              <CodeBlock
                title="PowerShell"
                language="powershell"
                code="(portfind --json | ConvertFrom-Json).ports | Where-Object port -eq 3000"
                idPrefix="recipe-ps-3000"
              />
            </section>

            {/* KEYBINDINGS */}
            <section id="keybindings" className="doc-section">
              <h2 className="section-title">Keyboard shortcuts</h2>
              <p className="section-description">
                Type to search in the terminal. Use these keys to navigate and manage ports.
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
              <h2 className="section-title">Platform support</h2>
              <p>Portfind lists TCP listeners on Windows, macOS and Linux. UDP sockets are excluded. The tray app runs on Windows only.</p>
              <p>Inspecting processes owned by other users may require administrator privileges on Windows or <code>sudo portfind</code> on macOS and Linux.</p>
            </section>

            {/* GUIDES */}
            <section id="guides" className="doc-section">
              <h2 className="section-title">Troubleshooting guides</h2>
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
                <span>portfind · </span>
                <a href="https://github.com/rpratap2111/portfind/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">
                  MIT License
                </a>
              </div>
              <div>
                Built by{' '}
                <a href="https://github.com/rpratap2111" target="_blank" rel="noopener noreferrer">
                  Rudra Pratap
                </a>
              </div>
            </footer>
          </div>
        </div>
      </main>

      {/* Ctrl+K Search Palette Modal */}
      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} onSelect={handleSelectSection} />}
    </>
  );
}
