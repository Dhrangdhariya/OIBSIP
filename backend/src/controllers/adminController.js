const User = require('../models/User');
const InventoryItem = require('../models/InventoryItem');
const Order = require('../models/Order');
const generateToken = require('../utils/generateToken');
const { isValidTransition } = require('../utils/orderStatus');


async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const admin = await User.findOne({ email: email.toLowerCase(), role: 'admin' }).select('+password');
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    const token = generateToken(admin._id, admin.role);
    res.json({
      token,
      user: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/inventory
 * Optional ?category=base|sauce|cheese|vegetable to filter; otherwise
 * returns everything grouped by category for the dashboard view.
 */
async function listInventory(req, res, next) {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;

    const items = await InventoryItem.find(filter).sort('category name');

    if (req.query.category) return res.json(items);

    const grouped = { base: [], sauce: [], cheese: [], vegetable: [], dip: [] };
    for (const item of items) grouped[item.category].push(item);
    res.json(grouped);
  } catch (err) {
    next(err);
  }
}

async function updateInventoryItem(req, res, next) {
  try {
    const { stock, price, lowStockThreshold, isActive } = req.body;
    const update = {};

    if (stock !== undefined) {
      if (stock < 0) return res.status(400).json({ message: 'Stock cannot be negative' });
      update.stock = stock;
    }
    if (price !== undefined) {
      if (price < 0) return res.status(400).json({ message: 'Price cannot be negative' });
      update.price = price;
    }
    if (lowStockThreshold !== undefined) {
      if (lowStockThreshold < 0) return res.status(400).json({ message: 'Threshold cannot be negative' });
      update.lowStockThreshold = lowStockThreshold;
    }
    if (isActive !== undefined) update.isActive = isActive;

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const item = await InventoryItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Inventory item not found' });

    Object.assign(item, update);

    const effectiveStock = update.stock !== undefined ? update.stock : item.stock;
    const effectiveThreshold =
      update.lowStockThreshold !== undefined ? update.lowStockThreshold : item.lowStockThreshold;
    if (effectiveStock > effectiveThreshold) {
      item.lowStockAlertSentAt = null;
    }

    await item.save();
    res.json(item);
  } catch (err) {
    next(err);
  }
}

async function listOrders(req, res, next) {
  try {
    const filter = { paymentStatus: 'paid' };
    if (req.query.status) filter.status = req.query.status;

    const orders = await Order.find(filter)
      .sort('-createdAt')
      .populate('user', 'name email phone')
      .select('-razorpaySignature');

    res.json(orders);
  } catch (err) {
    next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { status: nextStatus } = req.body;
    const order = await Order.findOne({ _id: req.params.id, paymentStatus: 'paid' });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (!isValidTransition(order.status, nextStatus)) {
      return res.status(400).json({
        message: `Cannot move order from "${order.status || 'none'}" to "${nextStatus}"`,
      });
    }

    order.status = nextStatus;
    order.statusHistory.push({ status: nextStatus });
    await order.save();

    res.json(order);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  adminLogin,
  listInventory,
  updateInventoryItem,
  listOrders,
  updateOrderStatus,
};
