const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  adminLogin,
  listInventory,
  updateInventoryItem,
  listOrders,
  updateOrderStatus,
} = require("../controllers/adminController");
const { protect, restrictTo } = require("../middleware/authMiddleware");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many attempts, please try again later" },
});

router.post("/login", loginLimiter, adminLogin);

router.use(protect, restrictTo("admin"));

router.get("/inventory", listInventory);
router.patch("/inventory/:id", updateInventoryItem);

router.get("/orders", listOrders);
router.patch("/orders/:id/status", updateOrderStatus);

module.exports = router;
