ALTER TABLE `workers` ADD `avatar` text DEFAULT '{"skin":1,"hair":"short","hairColor":1,"accessory":"none"}' NOT NULL;--> statement-breakpoint
-- Give existing workers varied avatars instead of all the same one.
UPDATE `workers` SET `avatar` = json_object(
  'skin', `id` % 5,
  'hair', CASE `id` % 7 WHEN 0 THEN 'short' WHEN 1 THEN 'long' WHEN 2 THEN 'curly' WHEN 3 THEN 'fringe' WHEN 4 THEN 'buzz' WHEN 5 THEN 'bun' ELSE 'bald' END,
  'hairColor', (`id` * 2) % 6,
  'accessory', CASE `id` % 4 WHEN 1 THEN 'glasses' WHEN 3 THEN 'headphones' ELSE 'none' END
);
