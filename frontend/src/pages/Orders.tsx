import { useEffect, useState } from 'react'
import { Clock3, ShoppingBag, Wallet } from 'lucide-react'
import { staffFetch } from '../lib/api'

type CartItem = { name: string; price: number; quantity: number }
type Order = { id: number; items: CartItem[]; total: number; status: 'Pending' | 'Preparing' | 'Completed'; created_at: string }
const cash = (value: number) => `₹${value.toLocaleString('en-IN')}`

function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const refresh = async () => {
      try {
        const response = await staffFetch('/api/orders')
        if (!response.ok) throw new Error('Could not load customer orders.')
        const rows = await response.json() as Array<Omit<Order, 'items'> & { items: string | CartItem[] }>
        if (active) {
          setOrders(rows.map((row) => ({ ...row, items: typeof row.items === 'string' ? JSON.parse(row.items) as CartItem[] : row.items })))
          setError('')
        }
      } catch {
        if (active) setError('Customer orders are temporarily unavailable. The view will retry automatically.')
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 3000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  const pending = orders.filter((order) => order.status === 'Pending').length
  const orderTotal = orders.reduce((sum, order) => sum + order.total, 0)

  return (
    <div className="dashboard-content orders-page">
      <section className="welcome-section"><div><span className="eyebrow">CUSTOMER ORDERS</span><h2>Order Management</h2><p>Orders from the customer site appear here automatically.</p></div><span className="live-feed-indicator"><span /> Live · refreshes every 3 seconds</span></section>
      <section className="stats-grid orders-stats-readonly">
        <article className="stat-card"><div className="stat-top"><span>Customer orders</span><ShoppingBag size={19} /></div><h3>{orders.length}</h3><div className="stat-bottom"><span>Saved in the shared database</span></div></article>
        <article className="stat-card"><div className="stat-top"><span>Pending</span><Clock3 size={19} /></div><h3>{pending}</h3><div className="stat-bottom"><span>New customer requests</span></div></article>
        <article className="stat-card"><div className="stat-top"><span>Order value</span><Wallet size={19} /></div><h3>{cash(orderTotal)}</h3><div className="stat-bottom"><span>Across saved orders</span></div></article>
      </section>
      <article className="panel customer-orders-panel">
        <div className="panel-heading"><div><h3>Incoming orders</h3><p>Newest customer submissions first</p></div><span className="panel-tag">{orders.length} total</span></div>
        {error && <p className="module-error">{error}</p>}
        {!orders.length && !error && <div className="orders-live-empty"><ShoppingBag size={27} /><strong>Waiting for the first customer order</strong><span>New orders will show up here without refreshing the page.</span><a href="/customer.html" target="_blank" rel="noreferrer">Open customer ordering site ↗</a></div>}
        <div className="orders-list">{orders.map((order) => <div className="order-row" key={order.id}><div className="order-row-top"><strong>Order #{order.id}</strong><span className={`order-status ${order.status.toLowerCase()}`}>{order.status}</span></div><p>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</p><div className="order-row-bottom"><span>{new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span><strong>{cash(order.total)}</strong></div></div>)}</div>
      </article>
      <p className="overview-disclaimer">Read-only staff view · Customer orders are stored in the shared SQLite database.</p>
    </div>
  )
}

export default Orders
