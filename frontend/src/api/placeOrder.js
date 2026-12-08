import client from "./client";
import { openRazorpayCheckout } from "./razorpayCheckout";

export async function placeOrder(items, user, delivery) {
  const { data: checkoutData } = await client.post("/orders/checkout", {
    items,
    deliveryAddress: delivery.deliveryAddress,
    contactPhone: delivery.contactPhone,
  });

  return new Promise((resolve, reject) => {
    openRazorpayCheckout({
      keyId: checkoutData.razorpay.keyId,
      orderId: checkoutData.razorpay.orderId,
      amount: checkoutData.razorpay.amount,
      currency: checkoutData.razorpay.currency,
      customerName: user?.name,
      customerEmail: user?.email,
      onSuccess: async (payload) => {
        try {
          const { data } = await client.post(
            `/orders/${checkoutData.orderId}/verify-payment`,
            payload,
          );
          resolve(data.order);
        } catch (err) {
          reject(err);
        }
      },
      onDismiss: () => {
        reject(new Error("Payment was cancelled"));
      },
    });
  });
}
