-- Atomic checkout. Called by the backend (src/controllers/orderController.js).
-- In ONE transaction it: locks the products in the cart, checks stock, creates the
-- address, order, order_items and payment, lowers stock, and empties the cart.
-- If anything fails, nothing is saved, so two people can never buy the last item.
-- Prices come from the products table, never from the browser.

CREATE OR REPLACE FUNCTION public.place_order(
  p_user_id        uuid,
  p_governorate    text,
  p_city           text,
  p_street         text,
  p_phone          text,
  p_payment_method text,
  p_shipping_fee   numeric
) RETURNS bigint
LANGUAGE plpgsql AS $$
DECLARE
  v_cart_id  bigint;
  v_address  bigint;
  v_order    bigint;
  v_subtotal numeric := 0;
  r          record;
BEGIN
  SELECT cart_id INTO v_cart_id FROM carts WHERE user_id = p_user_id;
  IF v_cart_id IS NULL OR NOT EXISTS (SELECT 1 FROM cart_items WHERE cart_id = v_cart_id) THEN
    RAISE EXCEPTION 'EMPTY_CART: Your cart is empty';
  END IF;

  -- Lock the product rows (in id order, to avoid deadlocks) and validate them.
  FOR r IN
    SELECT ci.product_id, ci.quantity, p.name_en, p.price, p.stock_qty, p.is_active
    FROM cart_items ci JOIN products p ON p.product_id = ci.product_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.product_id
    FOR UPDATE OF p
  LOOP
    IF NOT r.is_active THEN
      RAISE EXCEPTION 'UNAVAILABLE: "%" is no longer available', r.name_en;
    END IF;
    IF r.stock_qty < r.quantity THEN
      RAISE EXCEPTION 'OUT_OF_STOCK: Only % left of "%"', r.stock_qty, r.name_en;
    END IF;
    v_subtotal := v_subtotal + r.price * r.quantity;
  END LOOP;

  INSERT INTO addresses (user_id, governorate, city, street, phone)
  VALUES (p_user_id, p_governorate, p_city, p_street, p_phone)
  RETURNING address_id INTO v_address;

  INSERT INTO orders (user_id, address_id, status, subtotal, shipping_fee, total)
  VALUES (p_user_id, v_address, 'pending', v_subtotal, p_shipping_fee, v_subtotal + p_shipping_fee)
  RETURNING order_id INTO v_order;

  INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price)
  SELECT v_order, ci.product_id, p.name_en, ci.quantity, p.price
  FROM cart_items ci JOIN products p ON p.product_id = ci.product_id
  WHERE ci.cart_id = v_cart_id;

  UPDATE products p SET stock_qty = p.stock_qty - ci.quantity
  FROM cart_items ci WHERE ci.cart_id = v_cart_id AND ci.product_id = p.product_id;

  INSERT INTO payments (order_id, method, status, amount)
  VALUES (v_order, p_payment_method, 'pending', v_subtotal + p_shipping_fee);

  DELETE FROM cart_items WHERE cart_id = v_cart_id;
  UPDATE carts SET updated_at = now() WHERE cart_id = v_cart_id;

  RETURN v_order;
END $$;

-- Only the backend (service role) may call it, never the public anon key.
REVOKE ALL ON FUNCTION public.place_order(uuid,text,text,text,text,text,numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(uuid,text,text,text,text,text,numeric) TO service_role;
