import { useEffect, useState } from 'react';
import client from '../api/client';
import StatusStepper from '../components/StatusStepper';

const POLL_INTERVAL_MS = 8000;

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrders() {
      try {
        const { data } = await client.get('/orders/my');
        if (!cancelled) setOrders(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchOrders();
    const interval = setInterval(fetchOrders, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  if (loading) return <p className="page-status">Loading your orders…</p>;
  if (orders.length === 0) return <p className="page-status">You haven't placed any orders yet.</p>;

  return (
    <div className="orders-page">
      <h1>Your orders</h1>
      {orders.map((order) => (
        <div className="order-card" key={order._id}>
          <div className="order-card-header">
            <span>Order #{order._id.slice(-6).toUpperCase()}</span>
            <span>{new Date(order.createdAt).toLocaleString()}</span>
          </div>

          <ul className="order-items">
            {order.items.map((item, i) => (
              <li key={i}>
                {item.quantity} × {item.name} — ₹{item.lineTotal}
              </li>
            ))}
          </ul>

          <div className="order-total">Total: ₹{order.totalAmount}</div>
          <div className="order-delivery-info">
            Delivering to: {order.deliveryAddress} · {order.contactPhone}
          </div>

          {order.inventoryIssue && <p className="alert alert-error">{order.inventoryIssue}</p>}

          <StatusStepper status={order.status} />
        </div>
      ))}
    </div>
  );
}
