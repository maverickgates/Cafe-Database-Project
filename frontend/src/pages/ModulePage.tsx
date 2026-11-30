import React, { useEffect, useState } from 'react'
import { staffFetch } from '../lib/api'
const apiBase = import.meta.env.VITE_API_URL ?? ''
import { BrainCircuit, MessageSquareText, Package, Sparkles, TrendingUp } from 'lucide-react'

type Result = { message: string; label?: string; score?: number; model?: string; data?: string; training_rows?: number; forecast?: Array<{ day: string; predicted_orders: number }> }
type Stock = { name: string; qty: number; unit: string; reorder: number }
type FeedbackEntry = { id: number; comment: string; rating: number; created_at: string; order_id: number | null; sentiment: string | null; sentiment_score: number | null }
const stockSeed: Stock[] = [{ name: 'Arabica beans', qty: 2.5, unit: 'kg', reorder: 5 }, { name: 'Fresh milk', qty: 4, unit: 'L', reorder: 8 }, { name: 'Chocolate syrup', qty: 1, unit: 'bottle', reorder: 2 }, { name: 'Oat milk', qty: 6, unit: 'L', reorder: 3 }]
const cash = (n: number) => `₹${n.toLocaleString('en-IN')}`

export default function ModulePage({ page }: { page: string }) {
  const [stock, setStock] = useState<Stock[]>(() => { const saved = localStorage.getItem('cafeIqStock'); return saved ? JSON.parse(saved) as Stock[] : stockSeed })
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { localStorage.setItem('cafeIqStock', JSON.stringify(stock)) }, [stock])
  useEffect(() => {
    if (page !== 'Feedback') return
    let active = true
    const refresh = () => staffFetch('/api/feedback').then((response) => response.ok ? response.json() as Promise<FeedbackEntry[]> : []).then((entries) => { if (active) setFeedback(entries) }).catch(() => undefined)
    void refresh()
    const timer = window.setInterval(refresh, 3000)
    return () => { active = false; window.clearInterval(timer) }
  }, [page])
  const title: Record<string, string> = { Sales: 'Sales Analytics', Inventory: 'Inventory Management', Forecasts: 'Demand Forecasting', Feedback: 'Customer Feedback Analysis', 'AI Advisor': 'AI Business Advisor', Settings: 'Settings' }
  const request = async (path: string, body?: object) => {
    setBusy(true); setError('')
    try { const response = await fetch(`${apiBase}/api${path}`, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined }); if (!response.ok) throw new Error(`API returned ${response.status}`); setResult(await response.json()) }
    catch { setError('The local API is not running yet. Start the FastAPI service to use this model feature.') }
    finally { setBusy(false) }
  }
  const shell = (eyebrow: string, intro: string, content: React.ReactNode) => <div className="dashboard-content module-page"><div className="welcome-section"><div><span className="eyebrow">{eyebrow}</span><h2>{title[page] ?? page}</h2><p>{intro}</p></div></div>{content}<p className="overview-disclaimer">{page === 'Feedback' ? 'Customer-submitted ratings and comments are shown above; sentiment is an automated model prediction.' : 'Figures and example data are simulated for this project demonstration.'}</p></div>

  if (page === 'Sales') return shell('PERFORMANCE', 'Explore reproducible sample sales figures.', <>
    <div className="stats-grid">{[['7-day revenue', 42850], ['Orders', 284], ['Average order', 150.88], ['Top item revenue', 13760]].map(([n,v]) => <article className="stat-card" key={n}><div className="stat-top"><span>{n}</span><TrendingUp size={18}/></div><h3>{typeof v === 'number' && n !== 'Orders' ? cash(v) : v}</h3><div className="stat-bottom">Simulated sample period</div></article>)}</div>
    <article className="panel module-panel"><div className="panel-heading"><div><h3>Sample daily sales</h3><p>₹ revenue by day · simulated data</p></div></div><div className="mini-bars">{[['Mon',4200],['Tue',5800],['Wed',4900],['Thu',7200],['Fri',6500],['Sat',9100],['Sun',7800]].map(([d,v])=><div key={d}><span style={{height:`${Number(v)/100}px`}}/><small>{d}</small><b>{cash(Number(v))}</b></div>)}</div></article>
  </>)
  if (page === 'Inventory') return shell('STOCK CONTROL', 'Adjust quantities and see reorder warnings.', <article className="panel module-panel"><div className="panel-heading"><div><h3>Ingredient inventory</h3><p>On-hand quantity and reorder point</p></div><Package color="#B98252"/></div>{stock.map((item,i)=><div className="inventory-row" key={item.name}><div><strong>{item.name}</strong><span>{item.qty} {item.unit} · reorder below {item.reorder} {item.unit}</span></div><span className={`stock-status ${item.qty < item.reorder ? 'critical' : ''}`}>{item.qty < item.reorder ? 'Reorder' : 'In stock'}</span><div className="inventory-buttons"><button onClick={()=>setStock(s=>s.map((x,j)=>j===i?{...x,qty:Math.max(0,x.qty-1)}:x))}>−</button><button onClick={()=>setStock(s=>s.map((x,j)=>j===i?{...x,qty:x.qty+1}:x))}>+</button></div></div>)}</article>)
  if (page === 'Forecasts') return shell('MACHINE LEARNING', 'A scikit-learn Random Forest predicts demand from simulated historical data. A clearly labeled weekday-average fallback is used if the model library is blocked.', <article className="panel module-panel"><div className="module-callout"><BrainCircuit/><p>Training data is generated deterministically from weekday and seasonal patterns. Predictions are model outputs, not observed sales.</p></div><button className="quick-action" disabled={busy} onClick={()=>request('/forecast')}>{busy?'Predicting…':'Run 7-day forecast'}</button>{error&&<p className="module-error">{error}</p>}{result?.forecast&&<><p className="sample-note">Method: {result.model} · {result.data} · {result.training_rows} training rows</p><div className="forecast-grid">{result.forecast.map(x=><div className="forecast-cell" key={x.day}><span>{x.day}</span><strong>{x.predicted_orders}</strong><small>predicted orders</small></div>)}</div></>}</article>)
  if (page === 'Feedback') return shell('CUSTOMER VOICE', 'Read feedback submitted on the customer ordering site. New submissions appear automatically.', <article className="panel module-panel"><div className="panel-heading"><div><h3>Customer feedback</h3><p>Saved submissions · live refresh every 3 seconds</p></div><span className="panel-tag">{feedback.length} total</span></div>{error&&<p className="module-error">{error}</p>}{feedback.length === 0 ? <div className="orders-live-empty"><MessageSquareText size={26}/><strong>No customer feedback yet</strong><span>Ratings and comments will appear here when customers submit them.</span></div> : <div className="saved-feedback-list">{feedback.map((entry)=><article className="saved-feedback-entry" key={entry.id}><div className="feedback-entry-top"><span className="feedback-rating">{'★'.repeat(entry.rating)}{'☆'.repeat(5-entry.rating)}</span><time>{new Date(entry.created_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</time></div><p>{entry.comment}</p><div className="feedback-entry-meta">{entry.order_id && <span>Order #{entry.order_id}</span>}{entry.sentiment && <span>Model sentiment: <b>{entry.sentiment}</b>{entry.sentiment_score !== null && ` · ${Math.round(entry.sentiment_score*100)}% model confidence`}</span>}</div></article>)}</div>}</article>)
  if (page === 'AI Advisor') return shell('DECISION SUPPORT', 'Rule-based recommendations calculated from the sample metrics below. This is not generative AI.', <article className="panel module-panel"><div className="module-callout"><Sparkles/><p>Uses transparent business rules: checks stock thresholds and demand trends to produce explainable actions.</p></div><button className="quick-action" disabled={busy} onClick={()=>request('/advisor',{revenue:42850,orders:284,low_stock:3,top_item:'Cappuccino'})}>{busy?'Reviewing…':'Generate recommendations'}</button>{error&&<p className="module-error">{error}</p>}{result&&<p className="model-result">{result.message}</p>}</article>)
  return shell('PREFERENCES', 'These preferences are saved in this browser.', <article className="panel module-panel"><label className="settings-field">Café name<input defaultValue={localStorage.getItem('cafeName') ?? 'The Daily Grind'} onChange={e=>localStorage.setItem('cafeName',e.target.value)}/></label><label className="settings-field">Currency<select defaultValue={localStorage.getItem('currency') ?? 'INR'} onChange={e=>localStorage.setItem('currency',e.target.value)}><option value="INR">INR (₹)</option><option value="USD">USD ($)</option></select></label><p className="sample-note">No external API keys are used by the frontend.</p></article>)
}
