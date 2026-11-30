import React from 'react'
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  ShoppingBag,
  Package,
  CalendarDays,
  MessageSquareText,
  BrainCircuit,
  Settings,
  Coffee,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

interface SidebarProps {
  activePage: string
  onNavigate: (page: string) => void
}

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = React.useState(false)

  const navigation = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Sales', label: 'Sales Analytics', icon: ChartNoAxesCombined },
    { name: 'Orders', label: 'Order Management', icon: ShoppingBag },
    { name: 'Inventory', label: 'Inventory Management', icon: Package },
    { name: 'Forecasts', label: 'Demand Forecasting', icon: CalendarDays },
    { name: 'Feedback', label: 'Customer Feedback', icon: MessageSquareText },
    { name: 'AI Advisor', label: 'AI Business Advisor', icon: BrainCircuit },
  ]

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Coffee size={23} />
        </div>

        {!collapsed && (
          <div className="brand-text">
            <h2>CaféIQ</h2>
            <span>THE DAILY GRIND</span>
          </div>
        )}
      </div>

      <button
        className="sidebar-toggle"
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      <div className="sidebar-section-label">
        {!collapsed && 'WORKSPACE'}
      </div>

      <nav className="sidebar-navigation">
        {navigation.map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.name

          return (
            <button
              key={item.name}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.name)}
              title={collapsed ? item.name : undefined}
            >
              <Icon size={19} strokeWidth={1.8} />
              {!collapsed && <span>{item.label ?? item.name}</span>}
            </button>
          )
        })}
      </nav>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${activePage === 'Settings' ? 'active' : ''}`}
          onClick={() => onNavigate('Settings')}
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings size={19} strokeWidth={1.8} />
          {!collapsed && <span>Settings</span>}
        </button>

        {!collapsed && (
          <div className="sidebar-footer">
            <div className="cafe-avatar">DG</div>
            <div>
              <strong>The Daily Grind</strong>
              <span>Manager workspace</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
