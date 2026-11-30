import { useEffect, useState } from 'react'
import {
  TrendingUp, ShoppingBag, Wallet, Package,
  ArrowUpRight, ArrowDownRight, Coffee,
  ArrowRight, Sparkles,
  RefreshCw, ArrowUpDown,
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import Orders from './pages/Orders'
import ModulePage from './pages/ModulePage'
import './App.css'
import { staffFetch } from './lib/api'

type Period = '7 Days' | '30 Days' | '90 Days'
type OrderNotice = { id: number; kind: 'order' | 'feedback'; title: string; message: string; created_at: string; is_read: number; read_at: string | null }

const salesDataByPeriod = {
  '7 Days': [
    { day: 'Mon', sales: 4200 },
    { day: 'Tue', sales: 5800 },
    { day: 'Wed', sales: 4900 },
    { day: 'Thu', sales: 7200 },
    { day: 'Fri', sales: 6500 },
    { day: 'Sat', sales: 9100 },
    { day: 'Sun', sales: 7800 },
  ],
  '30 Days': [
    { day: 'Week 1', sales: 24000 },
    { day: 'Week 2', sales: 28500 },
    { day: 'Week 3', sales: 31200 },
    { day: 'Week 4', sales: 35000 },
  ],
  '90 Days': [
    { day: 'Month 1', sales: 92000 },
    { day: 'Month 2', sales: 105000 },
    { day: 'Month 3', sales: 118000 },
  ],
}

const periodStats = {
  '7 Days': { revenue: '₹42,850', orders: '284', average: '₹150.88' },
  '30 Days': { revenue: '₹1,18,700', orders: '812', average: '₹146.18' },
  '90 Days': { revenue: '₹3,15,000', orders: '2,140', average: '₹147.20' },
}

const revenueByPeriod = {
  '7 Days': '₹42,850',
  '30 Days': '₹1,18,700',
  '90 Days': '₹3,15,000',
}

const bestsellers = [
  { name: 'Cappuccino', category: 'Coffee', sold: 86, revenue: 13760 },
  { name: 'Iced Coffee', category: 'Cold drinks', sold: 64, revenue: 10240 },
  { name: 'Veg Sandwich', category: 'Food', sold: 51, revenue: 7140 },
  { name: 'Latte', category: 'Coffee', sold: 43, revenue: 7310 },
]

const inventoryAlerts = [
  { name: 'Arabica Coffee Beans', remaining: '2.5 kg remaining', status: 'Low stock' },
  { name: 'Fresh Milk', remaining: '4 litres remaining', status: 'Low stock' },
  { name: 'Chocolate Syrup', remaining: '1 bottle remaining', status: 'Critical' },
]

const insights = [
  'Saturday recorded the highest sales this week. Consider checking ingredient availability before the next weekend rush.',
  'Coffee products are performing strongly in the sample data. Review bean and milk stock before your next busy period.',
  'Cappuccino is currently your best-selling product. Consider monitoring its ingredient usage to avoid stock shortages.',
]

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('7 Days')
  const [sortByRevenue, setSortByRevenue] = useState(false)
  const [insightIndex, setInsightIndex] = useState(0)
  const [notifications, setNotifications] = useState<OrderNotice[]>([])
  const [toastQueue, setToastQueue] = useState<OrderNotice[]>([])

  useEffect(() => {
    let active = true
    let initialized = false
    let lastId = 0
    let loading = false
    const syncNotifications = async () => {
      if (loading) return
      loading = true
      try {
        const response = await staffFetch('/api/notifications')
        if (!response.ok) return
        const records = await response.json() as OrderNotice[]
        if (!active) return
        setNotifications(records)
        const latestId = records.reduce((max, entry) => Math.max(max, entry.id), lastId)
        const arrivals = initialized ? records.filter((entry) => entry.id > lastId).sort((a, b) => a.id - b.id) : records.filter((entry) => !entry.is_read).slice().reverse()
        if (arrivals.length) setToastQueue((current) => [...current, ...arrivals.filter((entry) => !current.some((queued) => queued.id === entry.id))].slice(-20))
        lastId = latestId
        initialized = true
      } catch {
        // Keep the staff dashboard usable while the API is temporarily unavailable.
      } finally {
        loading = false
      }
    }
    void syncNotifications()
    const interval = window.setInterval(syncNotifications, 2500)
    return () => { active = false; window.clearInterval(interval) }
  }, [])

  useEffect(() => {
    if (!toastQueue.length) return
    const timer = window.setTimeout(() => setToastQueue((current) => current.slice(1)), 5000)
    return () => window.clearTimeout(timer)
  }, [toastQueue])

  const markNotificationRead = async (id: number) => {
    try {
      const response = await staffFetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
      if (!response.ok) return
      const updated = await response.json() as OrderNotice
      setNotifications((current) => current.map((entry) => entry.id === id ? updated : entry))
      setToastQueue((current) => current.filter((entry) => entry.id !== id))
    } catch {
      // Leave it unread in history if the API cannot confirm the update.
    }
  }

  const salesData = salesDataByPeriod[selectedPeriod]
  const totalRevenue = revenueByPeriod[selectedPeriod]
  const currentStats = periodStats[selectedPeriod]

  const sortedBestsellers = [...bestsellers].sort((a, b) =>
    sortByRevenue ? b.revenue - a.revenue : b.sold - a.sold
  )

  const stats = [
    {
      title: 'Total Revenue',
      value: currentStats.revenue,
      change: '+12.8%',
      positive: true,
      icon: Wallet,
      note: 'vs. previous period',
    },
    {
      title: 'Total Orders',
      value: currentStats.orders,
      change: '+8.2%',
      positive: true,
      icon: ShoppingBag,
      note: 'vs. previous period',
    },
    {
      title: 'Average Order Value',
      value: currentStats.average,
      change: '+4.6%',
      positive: true,
      icon: TrendingUp,
      note: 'vs. previous period',
    },
    {
      title: 'Low Stock Items',
      value: '6',
      change: '+2 items',
      positive: false,
      icon: Package,
      note: 'need attention',
    },
  ]

  const navigate = (page: string) => setActivePage(page)

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={navigate} />

      <main className="main-content">
        <Topbar pageTitle={activePage} notifications={notifications} onRead={markNotificationRead} />
        {toastQueue[0] && <div className="order-toast" role="status"><span className="toast-check">✓</span><div><strong>{toastQueue[0].title}</strong><span>{toastQueue[0].message}</span></div><button aria-label="Dismiss notification" onClick={() => setToastQueue((current) => current.slice(1))}>×</button></div>}

        {activePage === 'Overview' ? (
          <div className="dashboard-content">

            <section className="welcome-section">
              <div>
                <span className="eyebrow">YOUR BUSINESS AT A GLANCE</span>
                <h2>Good morning, Manager <span>☕</span></h2>
                <p>Here's how The Daily Grind is performing.</p>
              </div>

              <div className="overview-actions">
                <button className="quick-action" onClick={() => navigate('Orders')}>
                  <ShoppingBag size={16} /> View Orders
                </button>
                <button className="quick-action" onClick={() => navigate('Inventory')}>
                  <Package size={16} /> Manage Stock
                </button>
              </div>
            </section>

            <section className="period-toolbar">
              <div>
                <strong>Performance overview</strong>
                <span>Explore your café's performance</span>
              </div>

              <div className="date-filter-group">
                {(['7 Days', '30 Days', '90 Days'] as const).map((period) => (
                  <button
                    key={period}
                    className={`date-filter ${selectedPeriod === period ? 'selected' : ''}`}
                    onClick={() => setSelectedPeriod(period)}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </section>

            <section className="stats-grid">
              {stats.map((stat) => {
                const Icon = stat.icon

                return (
                  <article className="stat-card" key={stat.title}>
                    <div className="stat-top">
                      <span>{stat.title}</span>
                      <div className="stat-icon"><Icon size={19} /></div>
                    </div>

                    <h3>{stat.value}</h3>

                    <div className="stat-bottom">
                      <span className={stat.positive ? 'positive' : 'negative'}>
                        {stat.positive
                          ? <ArrowUpRight size={15} />
                          : <ArrowDownRight size={15} />}
                        {stat.change}
                      </span>
                      <span>{stat.note}</span>
                    </div>
                  </article>
                )
              })}
            </section>

            <section className="dashboard-grid">
              <article className="panel sales-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Sales overview</h3>
                    <p>Revenue over the selected period</p>
                  </div>
                  <span className="panel-tag">{selectedPeriod}</span>
                </div>

                <div className="chart-summary">
                  <strong>{totalRevenue}</strong>
                  <span className="positive">
                    <ArrowUpRight size={15} /> 12.8%
                  </span>
                </div>

                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesData}>
                      <defs>
                        <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#B98252" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#B98252" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#2A303B" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="day" stroke="#858D9B" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                      <YAxis
                        stroke="#858D9B"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11 }}
                        tickFormatter={(value) => `₹${value / 1000}k`}
                        width={48}
                      />
                      <Tooltip
                        contentStyle={{
                          background: '#191E27',
                          border: '1px solid #343B48',
                          borderRadius: '10px',
                          color: '#E8D9C5',
                        }}
                        formatter={(value) => [
                          `₹${Number(value).toLocaleString('en-IN')}`,
                          'Sales',
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="sales"
                        stroke="#B98252"
                        strokeWidth={2.5}
                        fill="url(#salesGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </article>

              <article className="panel bestseller-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Best sellers</h3>
                    <p>Popular menu items</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setSortByRevenue(!sortByRevenue)}
                  >
                    <ArrowUpDown size={14} />
                    {sortByRevenue ? 'By revenue' : 'By quantity'}
                  </button>
                </div>

                <div className="bestseller-list">
                  {sortedBestsellers.map((item, index) => (
                    <div className="bestseller-item" key={item.name}>
                      <div className="product-icon">
                        {index === 0 ? <Coffee size={19} /> : <ShoppingBag size={19} />}
                      </div>
                      <div className="product-info">
                        <strong>{item.name}</strong>
                        <span>{item.category} · {item.sold} sold</span>
                      </div>
                      <strong className="product-revenue">
                        ₹{item.revenue.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            <section className="bottom-grid">
              <article className="panel stock-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Inventory alerts</h3>
                    <p>Items needing attention</p>
                  </div>
                  <button className="alert-count" onClick={() => navigate('Inventory')}>
                    6 alerts <ArrowRight size={13} />
                  </button>
                </div>

                {inventoryAlerts.map((item) => (
                  <button
                    className="stock-alert stock-alert-button"
                    key={item.name}
                    onClick={() => navigate('Inventory')}
                  >
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.remaining}</span>
                    </div>
                    <span className={`stock-status ${item.status === 'Critical' ? 'critical' : ''}`}>
                      {item.status}
                    </span>
                  </button>
                ))}
              </article>

              <article className="panel advisor-panel">
                <div className="advisor-icon"><Sparkles size={21} /></div>
                <span className="eyebrow">CAFÉIQ INSIGHT</span>
                <h3>Business recommendation</h3>
                <p>{insights[insightIndex]}</p>
                <span className="sample-note">
                  Illustrative insight based on sample figures
                </span>
                <button
                  className="insight-refresh"
                  onClick={() => setInsightIndex((insightIndex + 1) % insights.length)}
                >
                  <RefreshCw size={15} /> Refresh insight
                </button>
              </article>
            </section>

            <section className="overview-disclaimer">
              <Sparkles size={14} />
              Dashboard figures are simulated for the project demonstration.
              They are not actual café business records.
            </section>

          </div>
        ) : activePage === 'Orders' ? <Orders /> : <ModulePage key={activePage} page={activePage} />}

        <footer className="app-footer">
          <span>CaféIQ · The Daily Grind · <a href="/customer.html" target="_blank" rel="noreferrer">Open customer ordering site ↗</a></span>
          <span>Development preview · Sample data only</span>
        </footer>
      </main>
    </div>
  )
}

export default App
