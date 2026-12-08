const crypto = require("crypto");
const Order = require("../models/Order");
const InventoryItem = require("../models/InventoryItem");
const getRazorpay = require("../utils/razorpay");
const { priceOrder } = require("../utils/orderPricing");
const { PricingError } = require("../utils/pricing");

async function checkout(req, res, next) {
  try {
    const { items, deliveryAddress, contactPhone } = req.body;

    if (!deliveryAddress || !deliveryAddress.trim()) {
      return res.status(400).json({ message: "Delivery address is required" });
    }
    if (!contactPhone || !contactPhone.trim()) {
      return res.status(400).json({ message: "Contact phone is required" });
    }

    const { orderItems, totalAmount } = await priceOrder(items);

    if (totalAmount <= 0) {
      return res
        .status(400)
        .json({ message: "Order total must be greater than zero" });
    }

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      deliveryAddress: deliveryAddress.trim(),
      contactPhone: contactPhone.trim(),
      paymentStatus: "pending",
    });

    const razorpay = getRazorpay();
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      receipt: order._id.toString(),
      notes: { appOrderId: order._id.toString() },
    });

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    res.status(201).json({
      orderId: order._id,
      totalAmount: order.totalAmount,
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
      },
    });
  } catch (err) {
    if (err instanceof PricingError) {
      return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res
        .status(400)
        .json({ message: "Missing Razorpay payment fields" });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.paymentStatus === "paid") {
      return res.json({ message: "Order already confirmed", order });
    }
    if (order.razorpayOrderId !== razorpay_order_id) {
      return res
        .status(400)
        .json({ message: "Razorpay order id does not match this order" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      order.paymentStatus = "failed";
      await order.save();
      return res
        .status(400)
        .json({ message: "Payment verification failed - signature mismatch" });
    }

    const decrementTargets = [];
    for (const item of order.items) {
      if (item.type === "dip") {
        decrementTargets.push({ itemId: item.dip, qty: item.quantity });
        continue;
      }
      decrementTargets.push({ itemId: item.base, qty: item.quantity });
      decrementTargets.push({ itemId: item.sauce, qty: item.quantity });
      decrementTargets.push({ itemId: item.cheese, qty: item.quantity });
      for (const vegId of item.vegetables) {
        decrementTargets.push({ itemId: vegId, qty: item.quantity });
      }
    }

    const succeeded = [];
    let failedTarget = null;

    for (const target of decrementTargets) {
      const updated = await InventoryItem.decrementStock(
        target.itemId,
        target.qty,
      );
      if (!updated) {
        failedTarget = target;
        break;
      }
      succeeded.push(target);
    }

    if (failedTarget) {
      await Promise.all(
        succeeded.map((t) =>
          InventoryItem.findByIdAndUpdate(t.itemId, { $inc: { stock: t.qty } }),
        ),
      );
      const failedItem = await InventoryItem.findById(failedTarget.itemId);
      order.paymentStatus = "paid";
      order.inventoryIssue = `Ran out of stock for "${failedItem ? failedItem.name : "an ingredient"}" after payment was captured. Needs manual follow-up (refund or substitution).`;
      order.razorpayPaymentId = razorpay_payment_id;
      order.razorpaySignature = razorpay_signature;
      await order.save();

      return res.status(207).json({
        message:
          "Payment succeeded but stock ran out for part of this order. Our team will contact you.",
        order,
      });
    }

    order.paymentStatus = "paid";
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;
    order.status = "Order Received";
    order.statusHistory.push({ status: "Order Received" });
    await order.save();

    res.json({ message: "Payment verified, order confirmed", order });
  } catch (err) {
    next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({
      user: req.user._id,
      paymentStatus: "paid",
    })
      .sort("-createdAt")
      .select("-razorpaySignature");

    res.json(orders);
  } catch (err) {
    next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id).select(
      "-razorpaySignature",
    );
    if (!order) return res.status(404).json({ message: "Order not found" });

    const isOwner = order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Not authorised to view this order" });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
}

module.exports = { checkout, verifyPayment, getMyOrders, getOrderById };
