// Static guide pages, rendered to HTML at build time by prerender.mjs. They
// ship no React on the client: copy buttons and the theme toggle are wired by
// the small script in guideScript below.
import { Fragment } from 'react';
import { Terminal } from 'lucide-react';
import { guides, guideBySlug, UPDATED } from './guides.js';

const REPO = 'https://github.com/rpratap2111/portfind';

// Inline formatting: `code`, **bold** and [text](url).
function Text({ children }) {
  const parts = String(children).split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 3) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:/.test(link[2]);
      return (
        <a key={i} href={link[2]} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {link[1]}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function Code({ title, code }) {
  return (
    <div className="guide-code">
      <div className="guide-code-head">
        <span>{title}</span>
        <button type="button" className="guide-copy" data-copy={code} aria-label={`Copy ${title}`}>
          Copy
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function anchor(heading) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function Section({ s }) {
  return (
    <section className="guide-section" id={anchor(s.heading)}>
      <h2>{s.heading}</h2>
      {s.p?.map((t, i) => (
        <p key={i}>
          <Text>{t}</Text>
        </p>
      ))}
      {s.code?.map((c, i) => <Code key={i} {...c} />)}
      {s.p2?.map((t, i) => (
        <p key={i}>
          <Text>{t}</Text>
        </p>
      ))}
      {s.list && (
        <ul>
          {s.list.map((t, i) => (
            <li key={i}>
              <Text>{t}</Text>
            </li>
          ))}
        </ul>
      )}
      {s.table && (
        <div className="guide-table-wrap">
          <table className="guide-table">
            <thead>
              <tr>
                {s.table.head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>
                      <Text>{cell}</Text>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {s.note && (
        <p className="guide-note">
          <Text>{s.note}</Text>
        </p>
      )}
    </section>
  );
}

function Header() {
  return (
    <header className="guide-header">
      <a href="/" className="brand-link">
        <div className="brand-icon-wrapper">
          <Terminal size={19} strokeWidth={2.5} />
        </div>
        <span>portfind</span>
      </a>
      <nav className="guide-nav" aria-label="Site">
        <a href="/guides/">Guides</a>
        <a href="/">Docs</a>
        <a href={REPO} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        <button type="button" className="guide-theme" aria-label="Toggle light and dark theme">
          ◐
        </button>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="guide-footer">
      <p>
        portfind is free and open source (MIT). <a href="/">Documentation</a> ·{' '}
        <a href="/guides/">All guides</a> · <a href={REPO}>GitHub</a> ·{' '}
        <a href={`${REPO}/releases/latest`}>Download</a>
      </p>
    </footer>
  );
}

function GuideCard({ g }) {
  return (
    <a className="guide-card" href={`/guides/${g.slug}/`}>
      <strong>{g.title}</strong>
      <span>{g.description}</span>
    </a>
  );
}

export function GuidePage({ slug }) {
  const g = guideBySlug(slug);
  if (!g) throw new Error(`unknown guide: ${slug}`);
  return (
    <div className="guide-shell">
      <Header />
      <main className="guide-main">
        <nav className="guide-crumbs" aria-label="Breadcrumb">
          <a href="/">portfind</a> <span aria-hidden="true">›</span> <a href="/guides/">Guides</a>
        </nav>
        <article className="guide-article">
          <h1>{g.title}</h1>
          <p className="guide-meta">
            Updated <time dateTime={UPDATED}>{UPDATED}</time>
          </p>
          {g.intro.map((t, i) => (
            <p key={i} className="guide-intro">
              <Text>{t}</Text>
            </p>
          ))}
          {g.introCode && <Code {...g.introCode} />}
          <nav className="guide-toc" aria-label="On this page">
            <strong>On this page</strong>
            <ol>
              {g.sections.map((s) => (
                <li key={s.heading}>
                  <a href={`#${anchor(s.heading)}`}>{s.heading}</a>
                </li>
              ))}
            </ol>
          </nav>
          {g.sections.map((s) => (
            <Section key={s.heading} s={s} />
          ))}
        </article>
        <aside className="guide-related">
          <h2>Related guides</h2>
          <div className="guide-grid">
            {g.related.map((r) => (
              <GuideCard key={r} g={guideBySlug(r)} />
            ))}
          </div>
        </aside>
      </main>
      <Footer />
    </div>
  );
}

export function GuidesIndex() {
  return (
    <div className="guide-shell">
      <Header />
      <main className="guide-main">
        <nav className="guide-crumbs" aria-label="Breadcrumb">
          <a href="/">portfind</a> <span aria-hidden="true">›</span> <span>Guides</span>
        </nav>
        <h1 className="guide-index-title">Port troubleshooting guides</h1>
        <p className="guide-intro">
          Step-by-step fixes for "port already in use" errors on Windows, macOS and Linux: find the process holding
          a port, stop it safely, or move your app to another port.
        </p>
        <div className="guide-grid">
          {guides.map((g) => (
            <GuideCard key={g.slug} g={g} />
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

// Plain script for the static pages: copy buttons and the theme toggle. The
// theme key matches the main app's, so the choice carries across pages.
export const guideScript = `
document.addEventListener('click', function (e) {
  var b = e.target.closest('.guide-copy');
  if (b) {
    navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () {
      b.textContent = 'Copied'; b.classList.add('copied');
      setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('copied'); }, 1500);
    });
    return;
  }
  if (e.target.closest('.guide-theme')) {
    var r = document.documentElement;
    var t = r.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    r.setAttribute('data-theme', t);
    try { localStorage.setItem('portfind-theme', t); } catch (_) {}
  }
});
`;
