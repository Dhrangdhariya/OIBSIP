import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { placeOrder } from "../api/placeOrder";
import toastBus from "../api/toastBus";

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [contactPhone, setContactPhone] = useState(user?.phone || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Your cart is empty");
      return;
    }

    setSubmitting(true);
    try {
      const orderItems = items.map((i) =>
        i.type === "variety"
          ? { type: "variety", varietyId: i.varietyId, quantity: i.quantity }
          : {
              type: "custom",
              baseId: i.baseId,
              sauceId: i.sauceId,
              cheeseId: i.cheeseId,
              vegetableIds: i.vegetableIds,
              quantity: i.quantity,
            },
      );

      await placeOrder(orderItems, user, { deliveryAddress, contactPhone });
      clearCart();
      toastBus.success("Order placed!");
      navigate("/orders");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not complete the order",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <h1>Your cart</h1>
        <p className="page-status">
          Your cart is empty. <Link to="/">Browse pizzas</Link> or{" "}
          <Link to="/builder">build your own</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h1>Your cart</h1>

      <div className="cart-items">
        {items.map((item) => (
          <div className="cart-item" key={item.cartItemId}>
            <div className="cart-item-image">
              {item.imageUrl ? <img src={item.imageUrl} alt="" /> : "🍕"}
            </div>
            <div className="cart-item-details">
              <div className="cart-item-name">{item.displayName}</div>
              <div className="cart-item-price">₹{item.unitPrice} each</div>
            </div>
            <input
              type="number"
              min={1}
              max={10}
              value={item.quantity}
              onChange={(e) =>
                updateQuantity(item.cartItemId, Number(e.target.value))
              }
              className="inline-input"
            />
            <div className="cart-item-line-total">
              ₹{item.unitPrice * item.quantity}
            </div>
            <button
              type="button"
              className="btn-link"
              onClick={() => removeItem(item.cartItemId)}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <form className="checkout-form" onSubmit={handlePlaceOrder}>
        <h2>Delivery details</h2>
        {error && <p className="alert alert-error">{error}</p>}

        <label>
          Delivery address
          <textarea
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            required
            rows={3}
            placeholder="Flat/House no., street, area, city, pincode"
          />
        </label>
        <label>
          Contact phone
          <input
            type="tel"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            required
            placeholder="For the delivery rider to reach you"
          />
        </label>

        <div className="cart-total-row">
          <span>Estimated total</span>
          <span>₹{total}</span>
        </div>
        <p className="cart-total-note">
          Final price is confirmed by the server at payment time.
        </p>

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Processing…" : `Pay ₹${total}`}
        </button>
      </form>
    </div>
  );
}
