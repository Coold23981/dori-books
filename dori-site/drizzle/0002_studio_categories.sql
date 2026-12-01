UPDATE market_categories SET title = 'A4 originals', description = 'Original botanical drawings on A4 paper.' WHERE slug = 'a4-drawings' AND title = 'Original A4 botanical drawings';
UPDATE market_categories SET title = 'Canvases', description = 'Original botanical drawings on small canvases.' WHERE slug = 'mini-canvases' AND title = 'Mini botanical canvases';
UPDATE market_categories SET title = 'Small books', description = 'Small hand bound books with botanical artwork.', sort_order = 4 WHERE slug = 'japanese-journals' AND title = 'Japanese botanical journals';
UPDATE market_categories SET sort_order = 5 WHERE slug = 'botanical-bookmarks' AND sort_order = 4;
UPDATE market_categories SET description = 'Botanical bookmarks are being made. More to come.' WHERE slug = 'botanical-bookmarks' AND description = 'Hand drawn botanical bookmarks.';
INSERT OR IGNORE INTO market_categories (id, slug, title, description, sort_order, active) VALUES ('a4e46b34-64f9-4ee4-a001-75f24a584005', 'samplers', 'Samplers', 'Framed samplers of Japanese paper, card and decorative binding.', 3, 1);
