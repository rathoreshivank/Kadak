let loading;
export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  if (!loading)
    loading = new Promise((resolve) => {
      const script = document.createElement("script");
      const timer = setTimeout(() => finish(false), 20000);
      function finish(ok) {
        clearTimeout(timer);
        script.onload = script.onerror = null;
        if (!ok) {
          script.remove();
          loading = undefined;
        }
        resolve(ok);
      }
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => finish(Boolean(window.Razorpay));
      script.onerror = () => finish(false);
      document.head.append(script);
    });
  return loading;
}
