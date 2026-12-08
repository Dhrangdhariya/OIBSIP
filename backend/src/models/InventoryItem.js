const mongoose = require("mongoose");

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ["base", "sauce", "cheese", "vegetable", "dip"],
      required: true,
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    unit: {
      type: String,
      default: "units",
    },
    lowStockThreshold: {
      type: Number,
      default: 20,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lowStockAlertSentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

inventoryItemSchema.index({ category: 1, name: 1 }, { unique: true });

inventoryItemSchema.virtual("isLowStock").get(function isLowStock() {
  return this.stock <= this.lowStockThreshold;
});
inventoryItemSchema.set("toJSON", { virtuals: true });

inventoryItemSchema.statics.decrementStock = async function decrementStock(
  itemId,
  qty = 1,
) {
  return this.findOneAndUpdate(
    { _id: itemId, stock: { $gte: qty } },
    { $inc: { stock: -qty } },
    { new: true },
  );
};

inventoryItemSchema.statics.getUnalertedLowStock =
  function getUnalertedLowStock() {
    return this.find({
      isActive: true,
      lowStockAlertSentAt: null,
      $expr: { $lte: ["$stock", "$lowStockThreshold"] },
    });
  };

module.exports = mongoose.model("InventoryItem", inventoryItemSchema);
