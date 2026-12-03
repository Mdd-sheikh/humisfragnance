import { useEffect, useMemo, useState } from "react";
import axios from "axios";

/**
 * Asks the server what the cart will actually cost (items, coupon discount, shipping, total).
 * The same function prices the real order, so what the shopper sees is what they pay.
 *
 * Returns { quote, loading, error }. `quote` keeps the last good value while a refresh is in flight.
 */
export default function useQuote(apiUrl, cartItems, promoCode) {
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // stable key so the effect only reruns when the cart really changes
  const key = useMemo(
    () =>
      JSON.stringify([
        cartItems.map((i) => [i.id, i.variantId || null, i.qty]),
        promoCode || "",
      ]),
    [cartItems, promoCode]
  );

  useEffect(() => {
    if (cartItems.length === 0) {
      setQuote(null);
      setError(null);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await axios.post(
          `${apiUrl}/order/quote`,
          {
            items: cartItems.map((i) => ({
              productId: i.id,
              variantId: i.variantId || undefined,
              quantity: i.qty,
            })),
            promoCode: promoCode || undefined,
          },
          { signal: controller.signal }
        );
        setQuote(data);
        setError(null);
      } catch (err) {
        if (axios.isCancel(err)) return;
        setError(err.response?.data?.message || "Couldn't update your totals. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl, key]);

  return { quote, loading, error };
}
