import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Zap, Database, BarChart2,
  Settings, ChevronLeft, ChevronRight, BookTemplate,
  FileDown, Menu
} from 'lucide-react'
import { useAppStore } from '../../store'
import './Sidebar.css'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/sessions', icon: Zap, label: 'Sessions' },
  { to: '/dataset', icon: Database, label: 'Dataset' },
  { to: '/templates', icon: BookTemplate, label: 'Templates' },
  { to: '/stats', icon: BarChart2, label: 'Statistiques' },
  { to: '/export', icon: FileDown, label: 'Export' },
]

export default function Sidebar() {
  const { navCollapsed, toggleNav } = useAppStore()

  return (
    <aside className={`sidebar ${navCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {!navCollapsed && (
          <span className="sidebar-brand">
            <span className="brand-dot" />
            Dataset Studio
          </span>
        )}
        <button className="sidebar-toggle btn btn-icon" onClick={toggleNav}>
          {navCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon size={15} strokeWidth={1.5} />
            {!navCollapsed && <span>{label}</span>}
            {navCollapsed && <span className="tooltip">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <NavLink
          to="/settings"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <Settings size={15} strokeWidth={1.5} />
          {!navCollapsed && <span>Paramètres</span>}
          {navCollapsed && <span className="tooltip">Paramètres</span>}
        </NavLink>
      </div>
    </aside>
  )
}
