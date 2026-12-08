import { useEffect, useState } from "react";
import adminClient from "../../api/adminClient";

const ORDER_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];
const POLL_INTERVAL_MS = 10000;

function nextStatus(current) {
  const idx = ORDER_STATUSES.indexOf(current);
  return idx === -1 || idx === ORDER_STATUSES.length - 1
    ? null
    : ORDER_STATUSES[idx + 1];
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrders() {
      try {
        const { data } = await adminClient.get("/admin/orders");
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

  async function handleAdvance(order) {
    const next = nextStatus(order.status);
    if (!next) return;

    setUpdatingId(order._id);
    setError(null);
    try {
      const { data } = await adminClient.patch(
        `/admin/orders/${order._id}/status`,
        { status: next },
      );
      setOrders((prev) => prev.map((o) => (o._id === data._id ? data : o)));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update order status");
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) return <p className="page-status">Loading orders…</p>;

  return (
    <div className="admin-orders">
      <h1>Orders</h1>
      {error && <p className="alert alert-error">{error}</p>}
      {orders.length === 0 && <p className="page-status">No orders yet.</p>}

      {orders.map((order) => {
        const next = nextStatus(order.status);
        return (
          <div className="order-card" key={order._id}>
            <div className="order-card-header">
              <span>
                Order #{order._id.slice(-6).toUpperCase()} — {order.user?.name}{" "}
                ({order.user?.email})
              </span>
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
              📍 {order.deliveryAddress} · 📞 {order.contactPhone}
            </div>
            {order.inventoryIssue && (
              <p className="alert alert-error">{order.inventoryIssue}</p>
            )}

            <div className="order-status-row">
              <span className={`badge badge-status`}>{order.status}</span>
              {next ? (
                <button
                  type="button"
                  onClick={() => handleAdvance(order)}
                  disabled={updatingId === order._id}
                >
                  {updatingId === order._id
                    ? "Updating…"
                    : `Advance to "${next}"`}
                </button>
              ) : (
                <span className="order-complete">Delivered</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
