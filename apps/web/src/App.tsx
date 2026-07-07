import { useEffect, useState, type FormEvent } from 'react';
import {
  api,
  type Product,
  type Order,
  type Summary,
  type StatusBreakdown,
  type DayBreakdown,
} from './api';

const money = (cents: number) => `$${((cents ?? 0) / 100).toFixed(2)}`;

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [byStatus, setByStatus] = useState<StatusBreakdown[]>([]);
  const [byDay, setByDay] = useState<DayBreakdown[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function refreshAll() {
    setError(null);
    try {
      const [p, o, s, st, d] = await Promise.all([
        api.listProducts(),
        api.listOrders(),
        api.summary(),
        api.byStatus(),
        api.byDay(),
      ]);
      setProducts(p);
      setOrders(o);
      setSummary(s);
      setByStatus(st);
      setByDay(d);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    void refreshAll();
  }, []);

  // Product form state
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pCategory, setPCategory] = useState('electronics');

  async function submitProduct(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createProduct({
        name: pName,
        description: pDesc,
        priceCents: Math.round(parseFloat(pPrice || '0') * 100),
        category: pCategory,
      });
      setPName('');
      setPDesc('');
      setPPrice('');
      await refreshAll();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Order form state
  const [oCustomer, setOCustomer] = useState('cust_demo');
  const [oProductId, setOProductId] = useState('');
  const [oQty, setOQty] = useState('1');

  async function submitOrder(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createOrder({
        customerId: oCustomer,
        items: [{ productId: oProductId, quantity: parseInt(oQty || '1', 10) }],
      });
      await refreshAll();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Default the order's product dropdown to the first product once loaded.
  useEffect(() => {
    if (!oProductId && products.length) setOProductId(products[0].id);
  }, [products, oProductId]);

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>PulseCart</h1>
          <p className="subtitle">Orders &amp; Analytics · Firestore → BigQuery</p>
        </div>
        <button className="btn ghost" onClick={() => void refreshAll()} disabled={busy}>
          ↻ Refresh
        </button>
      </header>

      {error && <div className="banner error">{error}</div>}

      <section className="dashboard">
        <div className="stat">
          <span className="stat-label">Total Orders</span>
          <span className="stat-value">{summary?.orders ?? 0}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Total Revenue</span>
          <span className="stat-value">{money(summary?.revenue_cents ?? 0)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Products</span>
          <span className="stat-value">{products.length}</span>
        </div>
      </section>

      <div className="grid-2">
        <div className="card">
          <h2>Revenue by status</h2>
          <table>
            <thead>
              <tr><th>Status</th><th>Orders</th><th>Revenue</th></tr>
            </thead>
            <tbody>
              {byStatus.length === 0 && (
                <tr><td colSpan={3} className="muted">No data yet</td></tr>
              )}
              {byStatus.map((r) => (
                <tr key={r.status}>
                  <td>{r.status}</td><td>{r.orders}</td><td>{money(r.revenue_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>Revenue by day</h2>
          <table>
            <thead>
              <tr><th>Day</th><th>Orders</th><th>Revenue</th></tr>
            </thead>
            <tbody>
              {byDay.length === 0 && (
                <tr><td colSpan={3} className="muted">No data yet</td></tr>
              )}
              {byDay.map((r) => (
                <tr key={r.day}>
                  <td>{r.day}</td><td>{r.orders}</td><td>{money(r.revenue_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="hint">
        Analytics are fed by the event-driven ETL — after placing an order, give it a few
        seconds and hit ↻ Refresh to see the numbers update.
      </p>

      <div className="grid-2">
        <div className="card">
          <h2>Products</h2>
          <form className="form" onSubmit={submitProduct}>
            <input placeholder="Name" value={pName} onChange={(e) => setPName(e.target.value)} required />
            <input placeholder="Description" value={pDesc} onChange={(e) => setPDesc(e.target.value)} required />
            <div className="row">
              <input placeholder="Price (e.g. 19.99)" value={pPrice} onChange={(e) => setPPrice(e.target.value)} required />
              <input placeholder="Category" value={pCategory} onChange={(e) => setPCategory(e.target.value)} required />
            </div>
            <button className="btn" disabled={busy}>Add product</button>
          </form>
          <ul className="list">
            {products.map((p) => (
              <li key={p.id}>
                <span><strong>{p.name}</strong><span className="tag">{p.category}</span></span>
                <span>{money(p.priceCents)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h2>Orders</h2>
          <form className="form" onSubmit={submitOrder}>
            <input placeholder="Customer id" value={oCustomer} onChange={(e) => setOCustomer(e.target.value)} required />
            <div className="row">
              <select value={oProductId} onChange={(e) => setOProductId(e.target.value)} required>
                {products.length === 0 && <option value="">Add a product first</option>}
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — {money(p.priceCents)}</option>
                ))}
              </select>
              <input type="number" min="1" value={oQty} onChange={(e) => setOQty(e.target.value)} required />
            </div>
            <button className="btn" disabled={busy || products.length === 0}>Place order</button>
          </form>
          <ul className="list">
            {orders.map((o) => (
              <li key={o.id}>
                <span><strong>{o.customerId}</strong><span className="tag">{o.status}</span></span>
                <span>{money(o.totalCents)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="foot">Cloud Function · Firestore · Event-driven ETL · BigQuery</footer>
    </div>
  );
}
