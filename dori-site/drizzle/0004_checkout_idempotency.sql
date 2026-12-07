ALTER TABLE orders ADD COLUMN checkout_key TEXT;
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN checkout_payload_hash TEXT;
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN authorization_url TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX orders_checkout_key_unique ON orders (checkout_key);
