const express = require("express");
const {
  checkout,
  verifyPayment,
  getMyOrders,
  getOrderById,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/checkout", checkout);
router.post("/:id/verify-payment", verifyPayment);
router.get("/my", getMyOrders);
router.get("/:id", getOrderById);

module.exports = router;
