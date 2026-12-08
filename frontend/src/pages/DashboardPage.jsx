import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import { useCart } from "../context/CartContext";
import toastBus from "../api/toastBus";
import StatusStepper from "../components/StatusStepper";

export default function DashboardPage() {
  const { addItem } = useCart();
  const [varieties, setVarieties] = useState([]);
  const [dips, setDips] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [varietiesRes, ingredientsRes, ordersRes] = await Promise.all([
          client.get("/menu/varieties"),
          client.get("/menu/ingredients"),
          client.get("/orders/my"),
        ]);
        if (cancelled) return;
        setVarieties(varietiesRes.data);
        setDips(ingredientsRes.data.dip || []);
        setRecentOrders(
          ordersRes.data
            .filter((o) => o.status !== "Sent to Delivery")
            .slice(0, 3),
        );
      } catch (err) {
        if (!cancelled)
          setError("Could not load the dashboard. Please refresh.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const interval = setInterval(() => {
      client
        .get("/orders/my")
        .then((res) =>
          setRecentOrders(
            res.data.filter((o) => o.status !== "Sent to Delivery").slice(0, 3),
          ),
        )
        .catch(() => {});
    }, 8000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  function handleAddToCart(variety) {
    addItem({
      type: "variety",
      varietyId: variety._id,
      quantity: 1,
      displayName: variety.name,
      unitPrice: variety.basePrice,
      imageUrl: variety.imageUrl,
    });
    toastBus.success(`${variety.name} added to cart`);
  }

  function handleAddDipToCart(dip) {
    addItem({
      type: "dip",
      dipId: dip.id,
      quantity: 1,
      displayName: dip.name,
      unitPrice: dip.price,
    });
    toastBus.success(`${dip.name} added to cart`);
  }

  function handleImageError(e) {
    e.target.style.display = "none";
    e.target.nextSibling.style.display = "flex";
  }

  if (loading) return <p className="page-status">Loading menu…</p>;

  return (
    <div className="dashboard">
      {error && <p className="alert alert-error">{error}</p>}

      {recentOrders.length > 0 && (
        <section className="active-orders">
          <h2>Your active orders</h2>
          {recentOrders.map((order) => (
            <div className="active-order-card" key={order._id}>
              <StatusStepper status={order.status} />
            </div>
          ))}
          <Link to="/orders" className="btn-link">
            View all orders →
          </Link>
        </section>
      )}

      <section className="builder-cta">
        <div>
          <h2>Build your own pizza</h2>
          <p>
            Pick your base, sauce, cheese and toppings exactly how you want
            them.
          </p>
        </div>
        <Link to="/builder" className="btn-primary">
          Start building →
        </Link>
      </section>

      <h2>Our pizzas</h2>
      <div className="variety-grid">
        {varieties.map((variety) => (
          <div className="variety-card" key={variety._id}>
            <div className="variety-image-wrap">
              {variety.imageUrl && (
                <img
                  src={variety.imageUrl}
                  alt={variety.name}
                  onError={handleImageError}
                />
              )}
              <div
                className="variety-image-fallback"
                style={{ display: variety.imageUrl ? "none" : "flex" }}
              >
                🍕
              </div>
            </div>
            <h3>{variety.name}</h3>
            <p>{variety.description}</p>
            <div className="variety-footer">
              <span className="price">₹{variety.basePrice}</span>
              <button type="button" onClick={() => handleAddToCart(variety)}>
                Add to cart
              </button>
            </div>
          </div>
        ))}
        {varieties.length === 0 && (
          <p>No pizzas available right now - check back soon.</p>
        )}
      </div>

      {dips.length > 0 && (
        <>
          <h2>Dips &amp; sides</h2>
          <div className="dip-grid">
            {dips.map((dip) => (
              <div className="dip-card" key={dip.id}>
                <span>{dip.name}</span>
                <div className="dip-footer">
                  <span className="price">₹{dip.price}</span>
                  <button
                    type="button"
                    disabled={!dip.inStock}
                    onClick={() => handleAddDipToCart(dip)}
                  >
                    {dip.inStock ? "Add" : "Out of stock"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
