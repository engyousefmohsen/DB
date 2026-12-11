-- Used by the admin page (src/controllers/adminController.js). Run once in the Supabase SQL editor.
--
-- admin_set_order_status changes an order's status AND keeps everything else consistent in one transaction:
--   * cancelling an order puts its items back in stock and closes its payment
--   * marking an order paid (or delivered, for cash on delivery) marks its payment as paid
--   * a cancelled order can never be changed again, a delivered order can never be cancelled

CREATE OR REPLACE FUNCTION public.admin_set_order_status(p_order_id bigint, p_status text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_status text;
BEGIN
  IF p_status NOT IN ('pending', 'paid', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'INVALID: Unknown status "%"', p_status;
  END IF;

  SELECT status INTO v_status FROM orders WHERE order_id = p_order_id FOR UPDATE;
  IF v_status IS NULL THEN RAISE EXCEPTION 'NOT_FOUND: Order not found'; END IF;
  IF v_status = 'cancelled' THEN RAISE EXCEPTION 'INVALID: A cancelled order cannot be changed'; END IF;
  IF p_status = v_status THEN RETURN; END IF;

  IF p_status = 'cancelled' THEN
    IF v_status = 'delivered' THEN RAISE EXCEPTION 'INVALID: A delivered order cannot be cancelled'; END IF;

    UPDATE products p SET stock_qty = p.stock_qty + oi.qty
    FROM (SELECT product_id, SUM(quantity) AS qty FROM order_items WHERE order_id = p_order_id GROUP BY product_id) oi
    WHERE p.product_id = oi.product_id;

    UPDATE payments
    SET status = CASE WHEN status = 'paid' THEN 'refunded' ELSE 'failed' END
    WHERE order_id = p_order_id AND status IN ('pending', 'paid');

  ELSIF p_status IN ('paid', 'delivered') THEN
    UPDATE payments SET status = 'paid', paid_at = now()
    WHERE order_id = p_order_id AND status = 'pending';
  END IF;

  UPDATE orders SET status = p_status WHERE order_id = p_order_id;
END $$;

REVOKE ALL ON FUNCTION public.admin_set_order_status(bigint, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_order_status(bigint, text) TO service_role;
