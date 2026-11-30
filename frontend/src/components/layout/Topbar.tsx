
import { useState } from 'react'
import { Search, Bell, CalendarDays, MessageSquareText, ShoppingBag } from 'lucide-react'

type OrderNotice = { id: number; kind: 'order' | 'feedback'; title: string; message: string; created_at: string; is_read: number; read_at: string | null }

interface TopbarProps {
  pageTitle: string
  notifications: OrderNotice[]
  onRead: (id: number) => void
}

function Topbar({ pageTitle, notifications, onRead }: TopbarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const unreadCount = notifications.filter((notification) => !notification.is_read).length
  const titles: Record<string, string> = { Sales: 'Sales Analytics', Orders: 'Order Management', Inventory: 'Inventory Management', Forecasts: 'Demand Forecasting', Feedback: 'Customer Feedback Analysis', 'AI Advisor': 'AI Business Advisor' }
  const today = new Date()

  const formattedDate = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <header className="topbar">
      <div className="topbar-heading">
        <h1>{titles[pageTitle] ?? pageTitle}</h1>
        <p>Here's what's happening at your café today.</p>
      </div>

      <div className="topbar-actions">
        <div className="topbar-date">
          <CalendarDays size={16} />
          <span>{formattedDate}</span>
        </div>

        <button className="icon-button" aria-label="Search">
          <Search size={19} />
        </button>

        <div className="notification-wrap">
          <button className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>
            <Bell size={19} />
            {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
          </button>
          {notificationsOpen && <div className="notification-popover" role="dialog" aria-label="Notification history"><div className="notification-heading"><strong>Notification history</strong><span>{unreadCount} unread</span></div>{notifications.length === 0 ? <p className="notification-empty">Customer orders and feedback will appear here.</p> : <div className="notification-list">{notifications.map((notification) => <div className={`notification-entry ${notification.is_read ? 'read' : 'unread'}`} key={notification.id}><span className="notification-entry-icon">{notification.kind === 'order' ? <ShoppingBag size={15} /> : <MessageSquareText size={15} />}</span><div><strong>{notification.title}</strong><p>{notification.message}</p><small>{new Date(notification.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</small>{notification.is_read ? <span className="notification-read-label">Read</span> : <button className="notification-mark-read" onClick={() => onRead(notification.id)}>Mark as read</button>}</div></div>)}</div>}</div>}
        </div>

        <div className="profile-avatar">M</div>
      </div>
    </header>
  )
}

export default Topbar
