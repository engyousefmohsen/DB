-- Creates a profile for every account that signed up BEFORE the signup trigger existed.
-- Without a profile, a logged-in user cannot use the cart or place orders.
-- Safe to run more than once.
INSERT INTO public.profiles (id, full_name, phone)
SELECT u.id, u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'phone'
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);
