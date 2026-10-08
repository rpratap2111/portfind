import React from 'react';
import {
  Sparkles,
  Download,
  HelpCircle,
  PlaySquare,
  ShieldCheck,
  FolderGit2,
  RefreshCw,
  Container,
  Database,
  FileCode2,
  TerminalSquare,
  AlertCircle,
  BookOpen
} from 'lucide-react';

const NAV_GROUPS = [
  {
    title: 'Getting Started',
    items: [
      { id: 'overview', label: 'Overview', icon: Sparkles },
      { id: 'installation', label: 'Installation', icon: Download },
      { id: 'why-portfind', label: 'Why portfind?', icon: HelpCircle },
    ],
  },
  {
    title: 'Interactive Playground',
    items: [
      { id: 'simulator', label: 'Live CLI & TUI Simulator', icon: PlaySquare },
    ],
  },
  {
    title: 'Core Concepts',
    items: [
      { id: 'risk-tiers', label: 'Risk Tiers Guide', icon: ShieldCheck },
      { id: 'provenance', label: 'Project Awareness', icon: FolderGit2 },
      { id: 'port-fights', label: 'Port-Fight Detection', icon: RefreshCw },
      { id: 'docker', label: 'Docker Support', icon: Container },
      { id: 'history', label: 'Persistent History', icon: Database },
    ],
  },
  {
    title: 'Automation & Scripting',
    items: [
      { id: 'json-scripting', label: 'CLI Mode (--json)', icon: FileCode2 },
      { id: 'scripting-recipes', label: 'PowerShell & jq Recipes', icon: TerminalSquare },
    ],
  },
  {
    title: 'Reference',
    items: [
      { id: 'keybindings', label: 'TUI Keybindings', icon: TerminalSquare },
      { id: 'limitations', label: 'Platform & Limitations', icon: AlertCircle },
      { id: 'guides', label: 'Troubleshooting Guides', icon: BookOpen },
    ],
  },
];

export default function Sidebar({ activeId, onSelectSection, isOpen, onCloseMobile }) {
  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`} id="docs-sidebar">
      {NAV_GROUPS.map((group, gIdx) => (
        <div key={gIdx} className="sidebar-group">
          <div className="sidebar-group-title">{group.title}</div>
          <ul className="sidebar-nav-list">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeId === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    id={`sidebar-link-${item.id}`}
                    className={`sidebar-nav-link ${isActive ? 'active' : ''}`}
                    onClick={(e) => {
                      onSelectSection(item.id);
                      if (onCloseMobile) onCloseMobile();
                    }}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </aside>
  );
}
