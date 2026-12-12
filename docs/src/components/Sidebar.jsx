import { groups } from './sections.js';

export default function Sidebar({ activeId, isOpen, onCloseMobile }) {
  return (
    <nav aria-label="Documentation" className={`sidebar ${isOpen ? 'open' : ''}`} id="docs-sidebar">
      {groups.map(([group, items]) => (
        <div key={group}>
          <strong>{group}</strong>
          {items.map(([id, label]) => (
            <a key={id} href={`#${id}`} id={`sidebar-link-${id}`}
               aria-current={activeId === id ? 'location' : undefined} onClick={onCloseMobile}>
              {label}
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}
