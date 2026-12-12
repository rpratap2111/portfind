import { useEffect, useState } from 'react';
import { Menu, Moon, Search, Star, Sun, X } from 'lucide-react';

export default function Navbar({ onOpenSearch, onToggleTheme, sidebarOpen, onToggleSidebar, version }) {
  const [starCount, setStarCount] = useState(null);

  useEffect(() => {
    fetch('https://api.github.com/repos/rpratap2111/portfind')
      .then(res => res.json())
      .then(data => {
        if (typeof data.stargazers_count === 'number') setStarCount(data.stargazers_count);
      })
      .catch(() => {});
  }, []);

  return (
    <header className="navbar">
      <div className="wrap nav-row">
        <a href="#overview" className="brand-link" id="brand-logo-link">
          <img src="/favicon.svg" width="32" height="32" alt="" />
          portfind
        </a>
        <a href="https://github.com/rpratap2111/portfind/releases" target="_blank" rel="noopener noreferrer"
           className="version" id="navbar-version-badge" title="GitHub releases">{version}</a>
        <nav aria-label="Main">
          <a href="#installation">Docs</a>
          <a href="#simulator">Playground</a>
          <a href="/guides/">Guides</a>
        </nav>
        <button className="search-trigger" onClick={onOpenSearch} id="navbar-search-btn" aria-label="Search documentation">
          <Search size={16} /><span>Search docs</span><kbd>Ctrl K</kbd>
        </button>
        <button className="theme-btn" onClick={onToggleTheme} id="theme-toggle-btn" aria-label="Toggle color theme">
          <Sun className="sun" size={19} /><Moon className="moon" size={19} />
        </button>
        <a href="https://github.com/rpratap2111/portfind" target="_blank" rel="noopener noreferrer"
           className="github-link" id="github-repo-link" aria-label="Portfind on GitHub">
          <svg width="19" height="19" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.49-2.7-.94-2.7-.94-.36-.93-.9-1.17-.9-1.17-.72-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.67.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.35-1.02.08-2.12 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.43 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.74.54 1.49v2.17c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
          </svg>
          <span>GitHub</span>
          {starCount !== null && <span className="stars"><Star size={13} /> {starCount}</span>}
        </a>
        <button className="mobile-menu-btn" onClick={onToggleSidebar} aria-label="Toggle navigation menu"
                id="mobile-sidebar-toggle" aria-expanded={sidebarOpen} aria-controls="docs-sidebar">
          {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  );
}
