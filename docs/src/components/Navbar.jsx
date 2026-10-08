import React, { useState, useEffect } from 'react';
import { Terminal, Search, Moon, Sun, Menu, X, Star } from 'lucide-react';

const GithubIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export default function Navbar({ onOpenSearch, theme, onToggleTheme, sidebarOpen, onToggleSidebar, version = 'v1.5.0' }) {
  const [starCount, setStarCount] = useState(8);

  useEffect(() => {
    fetch('https://api.github.com/repos/rpratap2111/portfind')
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.stargazers_count === 'number') {
          setStarCount(data.stargazers_count);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <header className="navbar">
      <div className="nav-left">
        <button
          className="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          id="mobile-sidebar-toggle"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            display: 'none',
            alignItems: 'center',
            padding: '0.4rem',
            borderRadius: '6px'
          }}
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <a href="#overview" className="brand-link" id="brand-logo-link">
            <div className="brand-icon-wrapper">
              <Terminal size={19} strokeWidth={2.5} />
            </div>
            <span>portfind</span>
          </a>
          <a
            href="https://github.com/rpratap2111/portfind/releases"
            target="_blank"
            rel="noopener noreferrer"
            className="badge-version"
            id="navbar-version-badge"
            title="View latest GitHub release"
            style={{ textDecoration: 'none' }}
          >
            {version}
          </a>
        </div>
      </div>

      <div className="nav-right">
        <button
          className="search-trigger"
          onClick={onOpenSearch}
          id="navbar-search-btn"
          aria-label="Search documentation"
        >
          <Search size={15} />
          <span>Search docs...</span>
          <kbd className="kbd-shortcut">Ctrl K</kbd>
        </button>

        <a
          href="https://github.com/rpratap2111/portfind"
          target="_blank"
          rel="noopener noreferrer"
          className="github-star-btn"
          id="github-repo-link"
          title="Star rpratap2111/portfind on GitHub"
        >
          <GithubIcon size={16} />
          <span>GitHub</span>
          <div className="star-pill">
            <Star size={12} className="star-icon" />
            <span className="star-count">{starCount}</span>
          </div>
        </a>

        <button
          className="copy-button"
          onClick={onToggleTheme}
          id="theme-toggle-btn"
          aria-label="Toggle dark/light mode"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <style>{`
        @media (max-width: 860px) {
          .mobile-menu-btn {
            display: flex !important;
          }
          .search-trigger {
            min-width: auto;
            padding: 0.45rem 0.65rem;
          }
          .search-trigger span, .search-trigger kbd {
            display: none;
          }
        }
      `}</style>
    </header>
  );
}
