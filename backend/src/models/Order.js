const mongoose = require("mongoose");
const { ORDER_STATUSES } = require("../utils/orderStatus");

const orderItemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["variety", "custom", "dip"], required: true },
    name: { type: String, required: true },
    variety: { type: mongoose.Schema.Types.ObjectId, ref: "PizzaVariety" },
    base: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: function baseRequired() {
        return this.type !== "dip";
      },
    },
    sauce: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: function sauceRequired() {
        return this.type !== "dip";
      },
    },
    cheese: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: function cheeseRequired() {
        return this.type !== "dip";
      },
    },
    vegetables: [
      { type: mongoose.Schema.Types.ObjectId, ref: "InventoryItem" },
    ],
    dip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: function dipRequired() {
        return this.type === "dip";
      },
    },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: (v) => v.length > 0,
    },
    totalAmount: { type: Number, required: true, min: 0 },

    deliveryAddress: { type: String, required: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: String,
    razorpaySignature: String,

    status: {
      type: String,
      enum: ORDER_STATUSES,
    },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES },
        changedAt: { type: Date, default: Date.now },
      },
    ],

    inventoryIssue: { type: String },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
