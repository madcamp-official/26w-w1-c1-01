CREATE TABLE `users` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `google_sub` varchar(255) UNIQUE NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(320) UNIQUE NOT NULL,
  `picture_url` varchar(2048),
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE `categories` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `slug` varchar(32) UNIQUE NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` varchar(500),
  `sort_order` tinyint NOT NULL
);

CREATE TABLE `term_groups` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `category_id` bigint NOT NULL,
  `name` varchar(100) NOT NULL,
  `sort_order` tinyint NOT NULL
);

CREATE TABLE `terms` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `slug` varchar(64) UNIQUE NOT NULL,
  `term_group_id` bigint NOT NULL,
  `korean_name` varchar(100) NOT NULL,
  `english_name` varchar(150) NOT NULL,
  `description` varchar(1000) NOT NULL,
  `extra_keywords` varchar(500),
  `search_cues` varchar(1000) NOT NULL,
  `ai_request` varchar(2000) NOT NULL,
  `is_visual_example` boolean NOT NULL DEFAULT false,
  `color` varchar(32),
  `sort_order` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE `term_aliases` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `term_id` bigint NOT NULL,
  `alias` varchar(200) NOT NULL
);

CREATE TABLE `user_bookmarks` (
  `user_id` bigint NOT NULL,
  `term_id` bigint NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `term_id`)
);

CREATE TABLE `user_term_progress` (
  `user_id` bigint NOT NULL,
  `term_id` bigint NOT NULL,
  `completed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `term_id`)
);

CREATE TABLE `prompt_baskets` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `title` varchar(200) NOT NULL DEFAULT '내 프롬프트',
  `draft_text` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE `prompt_basket_items` (
  `basket_id` bigint NOT NULL,
  `term_id` bigint NOT NULL,
  `position` int NOT NULL,
  `prompt_text` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`basket_id`, `term_id`)
);

CREATE UNIQUE INDEX `term_groups_index_0` ON `term_groups` (`category_id`, `sort_order`);

CREATE INDEX `terms_index_1` ON `terms` (`term_group_id`);

CREATE UNIQUE INDEX `term_aliases_index_2` ON `term_aliases` (`term_id`, `alias`);

CREATE UNIQUE INDEX `prompt_basket_items_index_3` ON `prompt_basket_items` (`basket_id`, `position`);

ALTER TABLE `users` COMMENT = 'Google OAuth2 login user';

ALTER TABLE `categories` COMMENT = 'ui, design, motion, code, game';

ALTER TABLE `term_groups` COMMENT = 'Subcategory/filter displayed for each category';

ALTER TABLE `term_aliases` COMMENT = 'extra and cue/search aliases used for discovery';

ALTER TABLE `user_term_progress` COMMENT = 'Whether a term demo has been completed';

ALTER TABLE `prompt_basket_items` COMMENT = 'Prompt basket and custom prompt text shown in the writer';

ALTER TABLE `term_groups` ADD FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE;

ALTER TABLE `terms` ADD FOREIGN KEY (`term_group_id`) REFERENCES `term_groups` (`id`) ON DELETE RESTRICT;

ALTER TABLE `term_aliases` ADD FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE CASCADE;

ALTER TABLE `user_bookmarks` ADD FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

ALTER TABLE `user_bookmarks` ADD FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE CASCADE;

ALTER TABLE `user_term_progress` ADD FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

ALTER TABLE `user_term_progress` ADD FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE CASCADE;

ALTER TABLE `prompt_baskets` ADD FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

ALTER TABLE `prompt_basket_items` ADD FOREIGN KEY (`basket_id`) REFERENCES `prompt_baskets` (`id`) ON DELETE CASCADE;

ALTER TABLE `prompt_basket_items` ADD FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE RESTRICT;
