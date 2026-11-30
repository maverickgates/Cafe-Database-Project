import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, CheckCircle2, Coffee, Minus, Plus, Send, ShoppingBag, Sparkles } from 'lucide-react'

type MenuItem = { name: string; category: string; price: number }
type Cart = Record<string, number>
const apiBase = import.meta.env.VITE_API_URL ?? ''
const cash = (value: number) => `₹${value.toLocaleString('en-IN')}`

export default function CustomerPage() {
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [cart, setCart] = useState<Cart>({})
  const [loadingMenu, setLoadingMenu] = useState(true)
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [orderId, setOrderId] = useState<number | null>(null)
  const [orderError, setOrderError] = useState('')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [feedbackError, setFeedbackError] = useState('')

  useEffect(() => {
    fetch(`${apiBase}/api/menu`)
      .then((response) => { if (!response.ok) throw new Error('Menu unavailable'); return response.json() })
      .then((items: MenuItem[]) => setMenu(items))
      .catch(() => setOrderError('The café menu is temporarily unavailable. Please try again shortly.'))
      .finally(() => setLoadingMenu(false))
  }, [])

  const cartItems = useMemo(() => menu.filter((item) => cart[item.name]).map((item) => ({ ...item, quantity: cart[item.name] })), [cart, menu])
  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const setQuantity = (name: string, quantity: number) => setCart((current) => {
    const next = { ...current }
    if (quantity <= 0) delete next[name]
    else next[name] = quantity
    return next
  })

  const submitOrder = async () => {
    if (!cartItems.length) return
    setSubmittingOrder(true)
    setOrderError('')
    try {
      const response = await fetch(`${apiBase}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cartItems.map(({ name, price, quantity }) => ({ name, price, quantity })), total }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail ?? 'We could not place that order.')
      setOrderId(data.id)
      setCart({})
      setFeedbackMessage('')
      document.getElementById('customer-feedback')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch (error) {
      setOrderError(error instanceof Error ? error.message : 'We could not place that order. Please try again.')
    } finally {
      setSubmittingOrder(false)
    }
  }

  const submitFeedback = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmittingFeedback(true)
    setFeedbackError('')
    try {
      const response = await fetch(`${apiBase}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment, order_id: orderId }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail ?? 'We could not save your feedback.')
      setFeedbackMessage('Thank you. Your feedback has been received.')
      setComment('')
    } catch (error) {
      setFeedbackError(error instanceof Error ? error.message : 'We could not save your feedback. Please try again.')
    } finally {
      setSubmittingFeedback(false)
    }
  }

  const categories = [...new Set(menu.map((item) => item.category))]

  return (
    <div className="customer-site">
      <header className="customer-nav">
        <a className="customer-brand" href="#home"><span className="customer-brand-icon"><Coffee size={21} /></span><span><strong>The Daily Grind</strong><small>CAFE · ORDER ONLINE</small></span></a>
        <nav><a href="#menu">Menu</a><a href="#customer-feedback">Feedback</a></nav>
        <a className="customer-cart-link" href="#your-order"><ShoppingBag size={16} /><span>Your order</span><b>{Object.values(cart).reduce((sum, q) => sum + q, 0)}</b></a>
      </header>

      <main id="home">
        <section className="customer-hero">
          <div className="customer-hero-copy"><span className="customer-eyebrow"><Sparkles size={14} /> FRESHLY MADE, JUST FOR YOU</span><h1>A little pause.<br /><em>A really good coffee.</em></h1><p>Order your café favorites for pickup at The Daily Grind. Made with care, ready when you are.</p><a className="customer-primary-link" href="#menu">Explore the menu <ArrowRight size={17} /></a></div>
          <div className="customer-hero-art" aria-hidden="true"><div className="coffee-halo"><Coffee size={78} strokeWidth={1.1} /></div><span className="art-bean bean-one" /><span className="art-bean bean-two" /><span className="art-bean bean-three" /><span className="hero-note">YOUR EVERYDAY<br />COFFEE SPOT</span></div>
        </section>

        <div className="customer-content">
          <section id="menu" className="customer-menu-section">
            <div className="customer-section-title"><div><span className="customer-eyebrow">MADE TO ORDER</span><h2>Find your favorite</h2></div><p>Good ingredients. No fuss.</p></div>
            {loadingMenu ? <p className="customer-muted">Loading today’s menu…</p> : menu.length === 0 ? <p className="customer-error">{orderError}</p> : categories.map((category) => <div className="customer-category" key={category}><h3>{category}</h3><div className="customer-menu-grid">{menu.filter((item) => item.category === category).map((item) => <article className="customer-menu-card" key={item.name}><div className="menu-card-icon"><Coffee size={18} /></div><div className="menu-card-info"><h4>{item.name}</h4><span>{cash(item.price)}</span></div>{cart[item.name] ? <div className="menu-quantity"><button aria-label={`Remove one ${item.name}`} onClick={() => setQuantity(item.name, cart[item.name] - 1)}><Minus size={14} /></button><b>{cart[item.name]}</b><button aria-label={`Add one ${item.name}`} onClick={() => setQuantity(item.name, cart[item.name] + 1)}><Plus size={14} /></button></div> : <button className="menu-add" onClick={() => setQuantity(item.name, 1)}><Plus size={15} /> Add</button>}</article>)}</div></div>)}
          </section>

          <aside id="your-order" className="customer-order-card"><div className="customer-order-heading"><span className="customer-eyebrow">READY WHEN YOU ARE</span><h2>Your order</h2></div>{cartItems.length === 0 ? <div className="customer-empty-cart"><ShoppingBag size={24} /><p>Your basket is waiting for something good.</p></div> : <div className="customer-cart-lines">{cartItems.map((item) => <div className="customer-cart-line" key={item.name}><div><strong>{item.name}</strong><span>{item.quantity} × {cash(item.price)}</span></div><b>{cash(item.price * item.quantity)}</b></div>)}</div>}<div className="customer-order-total"><span>Total</span><strong>{cash(total)}</strong></div><button className="customer-checkout" disabled={!cartItems.length || submittingOrder} onClick={submitOrder}>{submittingOrder ? 'Placing order…' : 'Place pickup order'} <ArrowRight size={17} /></button>{orderError && <p className="customer-error">{orderError}</p>}{orderId && <p className="customer-order-success"><CheckCircle2 size={16} /> Order #{orderId} is in. We’ll get it started!</p>}<p className="customer-demo-note">Demo menu · simulated café project</p></aside>

          <section id="customer-feedback" className="customer-feedback-card"><div className="feedback-intro"><span className="customer-eyebrow">HELP US GET BETTER</span><h2>How was your visit?</h2><p>Your note goes straight to our café team.</p>{orderId && <span className="feedback-order-link">Linked to order #{orderId}</span>}</div><form onSubmit={submitFeedback}><label>Your rating</label><div className="rating-picker" role="radiogroup" aria-label="Your rating">{[1,2,3,4,5].map((star) => <button type="button" key={star} role="radio" aria-checked={rating === star} aria-label={`${star} out of 5 stars`} className={star <= rating ? 'rating-star selected' : 'rating-star'} onClick={() => setRating(star)}>★</button>)}</div><label htmlFor="customer-comment">A few words (at least 3 characters)</label><textarea id="customer-comment" maxLength={1000} required minLength={3} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Tell us what you enjoyed or what we could improve…"/><button className="customer-feedback-submit" disabled={submittingFeedback || comment.trim().length < 3}>{submittingFeedback ? 'Sending…' : 'Send feedback'} <Send size={15} /></button>{feedbackMessage && <p className="customer-order-success"><CheckCircle2 size={16} /> {feedbackMessage}</p>}{feedbackError && <p className="customer-error">{feedbackError}</p>}</form></section>
        </div>
      </main>

      <footer className="customer-footer"><a className="customer-brand" href="#home"><span className="customer-brand-icon"><Coffee size={17} /></span><strong>The Daily Grind</strong></a><span>Thanks for stopping by.</span><small>Orders and feedback are stored for this CaféIQ demonstration.</small></footer>
    </div>
  )
}
