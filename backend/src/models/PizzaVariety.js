const mongoose = require("mongoose");

const pizzaVarietySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true, default: "" },
    imageUrl: { type: String, default: "" },
    basePrice: { type: Number, required: true, min: 0 },

    base: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
    },
    sauce: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
    },
    cheese: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
    },
    vegetables: [
      { type: mongoose.Schema.Types.ObjectId, ref: "InventoryItem" },
    ],

    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("PizzaVariety", pizzaVarietySchema);
