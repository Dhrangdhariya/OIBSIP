const InventoryItem = require("../models/InventoryItem");

const BASE_PIZZA_PRICE = Number(process.env.CUSTOM_PIZZA_BASE_PRICE || 249);

class PricingError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function priceCustomPizza({
  baseId,
  sauceId,
  cheeseId,
  vegetableIds = [],
}) {
  if (!baseId || !sauceId || !cheeseId) {
    throw new PricingError(
      "Base, sauce and cheese selections are all required",
    );
  }

  const [base, sauce, cheese, vegetables] = await Promise.all([
    InventoryItem.findOne({ _id: baseId, category: "base", isActive: true }),
    InventoryItem.findOne({ _id: sauceId, category: "sauce", isActive: true }),
    InventoryItem.findOne({
      _id: cheeseId,
      category: "cheese",
      isActive: true,
    }),
    InventoryItem.find({
      _id: { $in: vegetableIds },
      category: "vegetable",
      isActive: true,
    }),
  ]);

  if (!base) throw new PricingError("Selected pizza base is not available");
  if (!sauce) throw new PricingError("Selected sauce is not available");
  if (!cheese) throw new PricingError("Selected cheese is not available");
  if (vegetables.length !== vegetableIds.length) {
    throw new PricingError("One or more selected vegetables are not available");
  }

  const outOfStock = [base, sauce, cheese, ...vegetables].filter(
    (i) => i.stock <= 0,
  );
  if (outOfStock.length > 0) {
    throw new PricingError(
      `Out of stock: ${outOfStock.map((i) => i.name).join(", ")}`,
    );
  }

  const addOnTotal =
    base.price +
    sauce.price +
    cheese.price +
    vegetables.reduce((sum, v) => sum + v.price, 0);

  const total = BASE_PIZZA_PRICE + addOnTotal;

  return {
    breakdown: {
      basePizzaPrice: BASE_PIZZA_PRICE,
      base: { id: base._id, name: base.name, price: base.price },
      sauce: { id: sauce._id, name: sauce.name, price: sauce.price },
      cheese: { id: cheese._id, name: cheese.name, price: cheese.price },
      vegetables: vegetables.map((v) => ({
        id: v._id,
        name: v.name,
        price: v.price,
      })),
    },
    total,
    resolvedItems: { base, sauce, cheese, vegetables },
  };
}

module.exports = { priceCustomPizza, PricingError, BASE_PIZZA_PRICE };
