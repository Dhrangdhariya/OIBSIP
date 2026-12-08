const cron = require("node-cron");
const InventoryItem = require("../models/InventoryItem");
const sendEmail = require("../utils/sendEmail");

async function checkLowStockAndNotify() {
  const lowItems = await InventoryItem.getUnalertedLowStock();

  if (lowItems.length === 0) return;

  const adminEmail =
    process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_SEED_EMAIL;
  if (!adminEmail) {
    console.warn(
      "[low-stock-cron] No ADMIN_ALERT_EMAIL/ADMIN_SEED_EMAIL set - skipping email",
    );
    return;
  }

  const rows = lowItems
    .map(
      (i) =>
        `<tr><td>${i.category}</td><td>${i.name}</td><td>${i.stock}</td><td>${i.lowStockThreshold}</td></tr>`,
    )
    .join("");

  try {
    await sendEmail({
      to: adminEmail,
      subject: `Low stock alert: ${lowItems.length} item(s) need restocking`,
      html: `
        <p>The following inventory items have fallen at or below their configured threshold:</p>
        <table border="1" cellpadding="6" cellspacing="0">
          <thead><tr><th>Category</th><th>Item</th><th>Current stock</th><th>Threshold</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p>Update stock from the admin inventory panel once restocked.</p>
      `,
    });

    await InventoryItem.updateMany(
      { _id: { $in: lowItems.map((i) => i._id) } },
      { $set: { lowStockAlertSentAt: new Date() } },
    );

    console.log(
      `[low-stock-cron] Alerted admin about ${lowItems.length} low-stock item(s)`,
    );
  } catch (err) {
    console.error(
      "[low-stock-cron] Failed to send low-stock email:",
      err.message,
    );
  }
}

function startLowStockCron() {
  const schedule = process.env.LOW_STOCK_CRON_SCHEDULE || "*/30 * * * *";

  if (!cron.validate(schedule)) {
    console.error(
      `[low-stock-cron] Invalid cron schedule "${schedule}", job not started`,
    );
    return;
  }

  cron.schedule(schedule, () => {
    checkLowStockAndNotify().catch((err) =>
      console.error("[low-stock-cron] Unexpected error during check:", err),
    );
  });

  console.log(`[low-stock-cron] Scheduled with pattern "${schedule}"`);
}

module.exports = { startLowStockCron, checkLowStockAndNotify };
