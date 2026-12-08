import toastBus from "./toastBus";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let scriptLoadPromise = null;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.onload = resolve;
    script.onerror = () =>
      reject(new Error("Failed to load Razorpay checkout script"));
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function openRazorpayCheckout({
  keyId,
  orderId,
  amount,
  currency,
  customerName,
  customerEmail,
  onSuccess,
  onDismiss,
}) {
  await loadRazorpayScript();

  const rzp = new window.Razorpay({
    key: keyId,
    order_id: orderId,
    amount,
    currency,
    name: "Pizza Place",
    description: "Pizza order payment",
    prefill: { name: customerName, email: customerEmail },
    theme: { color: "#d1402b" },
    handler: function handlePaymentSuccess(response) {
      onSuccess(response);
    },
    modal: {
      ondismiss: function handleDismiss() {
        if (onDismiss) onDismiss();
      },
    },
  });

  rzp.on("payment.failed", function handlePaymentFailed(response) {
    console.error("Razorpay payment failed:", response.error);
    toastBus.error(
      `Payment failed: ${response.error.description || "Please try again."}`,
    );
  });

  rzp.open();
}
