export {};

declare global {
  interface RazorpaySuccessResponse {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }

  interface RazorpayCheckoutOptions {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    prefill: { name: string; email: string; contact: string };
    notes: { bookingId: string; eventId: string };
    theme: { color: string; backdrop_color: string };
    retry: { enabled: boolean };
    modal: { ondismiss: () => void };
    handler: (response: RazorpaySuccessResponse) => void;
  }

  interface RazorpayCheckoutInstance {
    open: () => void;
    close: () => void;
    on: (event: string, callback: (response: unknown) => void) => void;
  }

  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}
