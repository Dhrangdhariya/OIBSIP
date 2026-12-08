const PizzaVariety = require("../models/PizzaVariety");
const InventoryItem = require("../models/InventoryItem");
const { priceCustomPizza, PricingError } = require("./pricing");

const MAX_QTY_PER_LINE = 10;

async function priceOrderItem(rawItem) {
  const quantity = Math.max(
    1,
    Math.min(MAX_QTY_PER_LINE, Number(rawItem.quantity) || 1),
  );

  if (rawItem.type === "variety") {
    const variety = await PizzaVariety.findOne({
      _id: rawItem.varietyId,
      isAvailable: true,
    }).populate("base sauce cheese vegetables");
    if (!variety)
      throw new PricingError("Selected pizza variety is not available");

    const allIngredients = [
      variety.base,
      variety.sauce,
      variety.cheese,
      ...variety.vegetables,
    ];
    const outOfStock = allIngredients.filter((i) => i.stock <= 0);
    if (outOfStock.length > 0) {
      throw new PricingError(
        `"${variety.name}" is currently unavailable: ${outOfStock.map((i) => i.name).join(", ")} out of stock`,
      );
    }

    return {
      type: "variety",
      varietyId: variety._id,
      name: variety.name,
      quantity,
      unitPrice: variety.basePrice,
      lineTotal: variety.basePrice * quantity,
      resolvedItems: {
        base: variety.base,
        sauce: variety.sauce,
        cheese: variety.cheese,
        vegetables: variety.vegetables,
      },
    };
  }

  if (rawItem.type === "dip") {
    const dip = await InventoryItem.findOne({
      _id: rawItem.dipId,
      category: "dip",
      isActive: true,
    });
    if (!dip) throw new PricingError("Selected dip is not available");
    if (dip.stock <= 0)
      throw new PricingError(`"${dip.name}" is currently out of stock`);

    return {
      type: "dip",
      dipId: dip._id,
      name: dip.name,
      quantity,
      unitPrice: dip.price,
      lineTotal: dip.price * quantity,
      resolvedItems: { dip },
    };
  }

  if (rawItem.type === "custom") {
    const priced = await priceCustomPizza({
      baseId: rawItem.baseId,
      sauceId: rawItem.sauceId,
      cheeseId: rawItem.cheeseId,
      vegetableIds: rawItem.vegetableIds,
    });

    return {
      type: "custom",
      name: "Custom Pizza",
      quantity,
      unitPrice: priced.total,
      lineTotal: priced.total * quantity,
      resolvedItems: priced.resolvedItems,
      breakdown: priced.breakdown,
    };
  }

  throw new PricingError(
    `Unknown item type "${rawItem.type}" - expected "variety" or "custom"`,
  );
}

async function priceOrder(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new PricingError("An order must contain at least one item");
  }

  const priced = await Promise.all(items.map(priceOrderItem));

  const orderItems = priced.map((p) => {
    if (p.type === "dip") {
      return {
        type: p.type,
        name: p.name,
        dip: p.resolvedItems.dip._id,
        quantity: p.quantity,
        unitPrice: p.unitPrice,
        lineTotal: p.lineTotal,
      };
    }
    return {
      type: p.type,
      variety: p.varietyId || undefined,
      base: p.resolvedItems.base._id,
      sauce: p.resolvedItems.sauce._id,
      cheese: p.resolvedItems.cheese._id,
      vegetables: p.resolvedItems.vegetables.map((v) => v._id),
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      lineTotal: p.lineTotal,
      name: p.name,
    };
  });

  const stockDecrements = [];
  for (const p of priced) {
    if (p.type === "dip") {
      stockDecrements.push({
        itemId: p.resolvedItems.dip._id,
        qty: p.quantity,
      });
      continue;
    }
    const { base, sauce, cheese, vegetables } = p.resolvedItems;
    stockDecrements.push({ itemId: base._id, qty: p.quantity });
    stockDecrements.push({ itemId: sauce._id, qty: p.quantity });
    stockDecrements.push({ itemId: cheese._id, qty: p.quantity });
    for (const veg of vegetables) {
      stockDecrements.push({ itemId: veg._id, qty: p.quantity });
    }
  }

  const totalAmount = priced.reduce((sum, p) => sum + p.lineTotal, 0);

  return { orderItems, totalAmount, stockDecrements };
}

module.exports = { priceOrder };
