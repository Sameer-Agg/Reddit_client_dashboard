-- Seed data for RedditOps Agency Client Portal (idempotent)

INSERT INTO public.packages (name, post_quota, comment_quota, price_cents, is_active)
VALUES
  ('Starter', 5, 15, 75000, true),
  ('Growth', 10, 25, 140000, true),
  ('Scale', 20, 50, 250000, true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.contributors (name, contact, reddit_username, status, notes)
VALUES
  ('Alex Mercer', 'Telegram: @alex_r_ops', 'u/tech_observer_99', 'active', 'SaaS, DevTools, and AI communities'),
  ('Maya Lin', 'Telegram: @maya_threads', 'u/product_builder_hk', 'active', 'Startups, B2B, and productivity'),
  ('Jordan Cole', 'Telegram: @jcole_reddit', 'u/fintech_daily', 'paused', 'Finance and ecommerce subreddits')
ON CONFLICT (reddit_username) DO NOTHING;
