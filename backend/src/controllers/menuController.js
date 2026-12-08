const InventoryItem = require("../models/InventoryItem");
const PizzaVariety = require("../models/PizzaVariety");
const { priceCustomPizza, PricingError } = require("../utils/pricing");

async function getVarieties(req, res, next) {
  try {
    const varieties = await PizzaVariety.find({ isAvailable: true })
      .populate("base sauce cheese vegetables", "name category")
      .sort("name");

    res.json(varieties);
  } catch (err) {
    next(err);
  }
}

async function getIngredients(req, res, next) {
  try {
    const items = await InventoryItem.find({ isActive: true }).sort(
      "category name",
    );

    const grouped = { base: [], sauce: [], cheese: [], vegetable: [], dip: [] };
    for (const item of items) {
      grouped[item.category].push({
        id: item._id,
        name: item.name,
        price: item.price,
        inStock: item.stock > 0,
      });
    }

    res.json(grouped);
  } catch (err) {
    next(err);
  }
}

async function priceCustomPizzaHandler(req, res, next) {
  try {
    const { baseId, sauceId, cheeseId, vegetableIds } = req.body;
    const result = await priceCustomPizza({
      baseId,
      sauceId,
      cheeseId,
      vegetableIds,
    });

    res.json({
      total: result.total,
      breakdown: result.breakdown,
    });
  } catch (err) {
    if (err instanceof PricingError) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
}

module.exports = { getVarieties, getIngredients, priceCustomPizzaHandler };
