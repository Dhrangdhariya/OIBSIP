const express = require("express");
const {
  getVarieties,
  getIngredients,
  priceCustomPizzaHandler,
} = require("../controllers/menuController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/varieties", protect, getVarieties);
router.get("/ingredients", protect, getIngredients);
router.post("/custom-pizza/price", protect, priceCustomPizzaHandler);

module.exports = router;
