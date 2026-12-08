import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../api/client";
import { useCart } from "../context/CartContext";
import toastBus from "../api/toastBus";

const STEP_TITLES = [
  "Choose your base",
  "Choose your sauce",
  "Choose your cheese",
  "Add vegetables",
  "Add a dip (optional)",
  "Review & add to cart",
];

export default function BuilderPage() {
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [ingredients, setIngredients] = useState(null);
  const [step, setStep] = useState(0);
  const [selection, setSelection] = useState({
    baseId: "",
    sauceId: "",
    cheeseId: "",
    vegetableIds: [],
    dipIds: [],
  });
  const [quantity, setQuantity] = useState(1);
  const [pricing, setPricing] = useState(null);
  const [pricingError, setPricingError] = useState(null);
  const [loadingPrice, setLoadingPrice] = useState(false);

  useEffect(() => {
    client.get("/menu/ingredients").then((res) => setIngredients(res.data));
  }, []);

  useEffect(() => {
    if (step !== 5) return;
    setLoadingPrice(true);
    setPricingError(null);
    client
      .post("/menu/custom-pizza/price", selection)
      .then((res) => setPricing(res.data))
      .catch((err) =>
        setPricingError(
          err.response?.data?.message || "Could not price this pizza",
        ),
      )
      .finally(() => setLoadingPrice(false));
  }, [step]);

  if (!ingredients) return <p className="page-status">Loading ingredients…</p>;

  function toggleVegetable(id) {
    setSelection((prev) => ({
      ...prev,
      vegetableIds: prev.vegetableIds.includes(id)
        ? prev.vegetableIds.filter((v) => v !== id)
        : [...prev.vegetableIds, id],
    }));
  }

  function toggleDip(id) {
    setSelection((prev) => ({
      ...prev,
      dipIds: prev.dipIds.includes(id)
        ? prev.dipIds.filter((d) => d !== id)
        : [...prev.dipIds, id],
    }));
  }

  function canAdvance() {
    if (step === 0) return !!selection.baseId;
    if (step === 1) return !!selection.sauceId;
    if (step === 2) return !!selection.cheeseId;
    return true; // vegetables and dips are optional
  }

  function handleAddToCart() {
    addItem({
      type: "custom",
      baseId: selection.baseId,
      sauceId: selection.sauceId,
      cheeseId: selection.cheeseId,
      vegetableIds: selection.vegetableIds,
      quantity,
      displayName: "Custom Pizza",
      unitPrice: pricing.total,
    });

    for (const dipId of selection.dipIds) {
      const dip = ingredients.dip.find((d) => d.id === dipId);
      if (!dip) continue;
      addItem({
        type: "dip",
        dipId: dip.id,
        quantity: 1,
        displayName: dip.name,
        unitPrice: dip.price,
      });
    }

    toastBus.success(
      selection.dipIds.length > 0
        ? "Pizza and dip(s) added to cart"
        : "Custom pizza added to cart",
    );
    navigate("/cart");
  }

  function renderPickStep(category, selectedKey) {
    const options = ingredients[category];
    return (
      <div className="builder-options">
        {options.map((opt) => (
          <label
            key={opt.id}
            className={`builder-option ${selection[selectedKey] === opt.id ? "selected" : ""} ${
              !opt.inStock ? "disabled" : ""
            }`}
          >
            <input
              type="radio"
              name={category}
              disabled={!opt.inStock}
              checked={selection[selectedKey] === opt.id}
              onChange={() =>
                setSelection((prev) => ({ ...prev, [selectedKey]: opt.id }))
              }
            />
            <span>{opt.name}</span>
            {opt.price > 0 && (
              <span className="addon-price">+₹{opt.price}</span>
            )}
            {!opt.inStock && (
              <span className="out-of-stock-tag">Out of stock</span>
            )}
          </label>
        ))}
      </div>
    );
  }

  return (
    <div className="builder">
      <h1>{STEP_TITLES[step]}</h1>
      <div className="builder-progress">Step {Math.min(step + 1, 6)} of 6</div>

      {step === 0 && renderPickStep("base", "baseId")}
      {step === 1 && renderPickStep("sauce", "sauceId")}
      {step === 2 && renderPickStep("cheese", "cheeseId")}

      {step === 3 && (
        <div className="builder-options">
          {ingredients.vegetable.map((veg) => (
            <label
              key={veg.id}
              className={`builder-option ${selection.vegetableIds.includes(veg.id) ? "selected" : ""} ${
                !veg.inStock ? "disabled" : ""
              }`}
            >
              <input
                type="checkbox"
                disabled={!veg.inStock}
                checked={selection.vegetableIds.includes(veg.id)}
                onChange={() => toggleVegetable(veg.id)}
              />
              <span>{veg.name}</span>
              {veg.price > 0 && (
                <span className="addon-price">+₹{veg.price}</span>
              )}
              {!veg.inStock && (
                <span className="out-of-stock-tag">Out of stock</span>
              )}
            </label>
          ))}
        </div>
      )}

      {step === 4 && (
        <div className="builder-options">
          {ingredients.dip.map((dip) => (
            <label
              key={dip.id}
              className={`builder-option ${selection.dipIds.includes(dip.id) ? "selected" : ""} ${
                !dip.inStock ? "disabled" : ""
              }`}
            >
              <input
                type="checkbox"
                disabled={!dip.inStock}
                checked={selection.dipIds.includes(dip.id)}
                onChange={() => toggleDip(dip.id)}
              />
              <span>{dip.name}</span>
              {dip.price > 0 && (
                <span className="addon-price">+₹{dip.price}</span>
              )}
              {!dip.inStock && (
                <span className="out-of-stock-tag">Out of stock</span>
              )}
            </label>
          ))}
          {ingredients.dip.length === 0 && <p>No dips available right now.</p>}
        </div>
      )}

      {step === 5 && (
        <div className="order-summary">
          {loadingPrice && <p>Calculating price…</p>}
          {pricingError && <p className="alert alert-error">{pricingError}</p>}
          {pricing && (
            <>
              <ul className="summary-breakdown">
                <li>
                  <span>Base pizza</span>{" "}
                  <span>₹{pricing.breakdown.basePizzaPrice}</span>
                </li>
                <li>
                  <span>{pricing.breakdown.base.name}</span>{" "}
                  <span>+₹{pricing.breakdown.base.price}</span>
                </li>
                <li>
                  <span>{pricing.breakdown.sauce.name}</span>{" "}
                  <span>+₹{pricing.breakdown.sauce.price}</span>
                </li>
                <li>
                  <span>{pricing.breakdown.cheese.name}</span>{" "}
                  <span>+₹{pricing.breakdown.cheese.price}</span>
                </li>
                {pricing.breakdown.vegetables.map((v) => (
                  <li key={v.id}>
                    <span>{v.name}</span> <span>+₹{v.price}</span>
                  </li>
                ))}
              </ul>

              {selection.dipIds.length > 0 && (
                <>
                  <p className="dips-note">
                    Dips (added as separate items, charged on top of the pizza):
                  </p>
                  <ul className="summary-breakdown">
                    {selection.dipIds.map((dipId) => {
                      const dip = ingredients.dip.find((d) => d.id === dipId);
                      return dip ? (
                        <li key={dipId}>
                          <span>{dip.name}</span> <span>₹{dip.price}</span>
                        </li>
                      ) : null;
                    })}
                  </ul>
                </>
              )}

              <div className="quantity-row">
                <label>Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(
                      Math.max(1, Math.min(10, Number(e.target.value))),
                    )
                  }
                />
              </div>

              <div className="summary-total">
                <span>Total (pizza + dips)</span>
                <span>
                  ₹
                  {pricing.total * quantity +
                    selection.dipIds.reduce((sum, id) => {
                      const dip = ingredients.dip.find((d) => d.id === id);
                      return sum + (dip ? dip.price : 0);
                    }, 0)}
                </span>
              </div>

              <button
                type="button"
                className="btn-primary"
                onClick={handleAddToCart}
              >
                Add to cart
              </button>
            </>
          )}
        </div>
      )}

      <div className="builder-nav">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
        {step < 5 && (
          <button
            type="button"
            className="btn-primary"
            disabled={!canAdvance()}
            onClick={() => setStep(step + 1)}
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
}
