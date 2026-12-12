import { useState, useEffect, useRef } from 'react';
import { Search, X, ChevronRight } from 'lucide-react';
import { groups } from './sections.js';

const topics = groups.flatMap(([group, items]) =>
  items.map(([id, title, description]) => ({ group, id, title, description }))
);

export default function SearchModal({ onClose, onSelect }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const dialog = useRef(null);
  const result = useRef(null);

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    result.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [selected, query]);

  const filtered = topics.filter(({ title, description, group }) =>
    [title, description, group].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  function choose(id) {
    onClose();
    onSelect(id);
  }

  function navigate(event) {
    if (!filtered.length) return;
    if (event.key === 'Enter') choose(filtered[selected].id);
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setSelected((selected + step + filtered.length) % filtered.length);
    }
  }

  return (
    <dialog className="search-modal-box" ref={dialog} onCancel={onClose} aria-label="Search documentation"
      onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="search-input-wrapper">
        <Search size={18} />
        <input autoFocus role="combobox" aria-label="Search docs" aria-expanded="true"
          aria-controls="search-palette-results" aria-activedescendant={filtered[selected]?.id && 'match-' + filtered[selected].id}
          placeholder="Search docs…" onKeyDown={navigate} id="search-palette-input" value={query}
          onChange={event => { setQuery(event.target.value); setSelected(0); }} />
        <button aria-label="Close search" onClick={onClose}><X size={18} /></button>
      </div>
      <ul role="listbox" aria-label="Matching topics" id="search-palette-results">
        {filtered.map(({ id, title, description }, index) => (
          <li key={id} id={'match-' + id} role="option" aria-selected={index === selected}
            ref={index === selected ? result : null} onClick={() => choose(id)}>
            <div><strong>{title}</strong><p>{description}</p></div>
            <ChevronRight size={16} />
          </li>
        ))}
      </ul>
      {!filtered.length && <p role="status">No matches. Try “install” or “Docker”.</p>}
      <footer>↑ ↓ Navigate · Enter to open · Esc to close</footer>
    </dialog>
  );
}
