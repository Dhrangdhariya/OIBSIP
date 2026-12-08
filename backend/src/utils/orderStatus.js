const ORDER_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];

function isValidTransition(currentStatus, nextStatus) {
  const currentIndex = ORDER_STATUSES.indexOf(currentStatus);
  const nextIndex = ORDER_STATUSES.indexOf(nextStatus);

  if (nextIndex === -1) return false; // not a recognised status at all
  if (currentIndex === -1) return nextIndex === 0; // no status yet -> must start at step 1
  return nextIndex === currentIndex + 1; // exactly one step forward
}

module.exports = { ORDER_STATUSES, isValidTransition };
