-- 이름, 이메일, 사진은 /api/v1/users/me에서 Google 로그인 세션으로 조회한다.
CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `google_sub` varchar(255) UNIQUE NOT NULL
);

-- 분야 탭과 분야별 필터
CREATE TABLE IF NOT EXISTS `categories` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `slug` varchar(32) UNIQUE NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` varchar(500),
  `sort_order` tinyint NOT NULL
);

CREATE TABLE IF NOT EXISTS `term_groups` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `category_id` bigint NOT NULL,
  `name` varchar(100) NOT NULL,
  `sort_order` tinyint NOT NULL,
  UNIQUE (`category_id`, `sort_order`),
  FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE
);

-- slug는 data/terms.js의 id, sort_order는 필터 적용 전 전체 용어 순서다.
CREATE TABLE IF NOT EXISTS `terms` (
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
  `sort_order` int NOT NULL DEFAULT 0,
  FOREIGN KEY (`term_group_id`) REFERENCES `term_groups` (`id`) ON DELETE RESTRICT
);

-- 체험 기록을 초기화해도 북마크는 유지한다.
CREATE TABLE IF NOT EXISTS `user_bookmarks` (
  `user_id` bigint NOT NULL,
  `term_id` bigint NOT NULL,
  PRIMARY KEY (`user_id`, `term_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `user_term_progress` (
  `user_id` bigint NOT NULL,
  `term_id` bigint NOT NULL,
  PRIMARY KEY (`user_id`, `term_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE CASCADE
);

-- 사용자가 이름을 붙여 저장한 프롬프트. content에는 전체 편집을 마친 본문을 저장한다.
CREATE TABLE IF NOT EXISTS `saved_prompts` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `title` varchar(200) NOT NULL CHECK (CHAR_LENGTH(TRIM(`title`)) > 0),
  `content` mediumtext NOT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);

-- 작성 중인 목록을 변경해도 저장 당시의 용어별 문장과 순서는 유지한다.
CREATE TABLE IF NOT EXISTS `saved_prompt_items` (
  `prompt_id` bigint NOT NULL,
  `term_id` bigint NOT NULL,
  `position` int NOT NULL,
  `prompt_text` text NOT NULL,
  PRIMARY KEY (`prompt_id`, `term_id`),
  UNIQUE (`prompt_id`, `position`),
  FOREIGN KEY (`prompt_id`) REFERENCES `saved_prompts` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON DELETE RESTRICT
);

-- 닉네임은 건의 당시 공개하기로 한 이름이다. 연결된 블록이 있으면 반영된 건의다.
CREATE TABLE IF NOT EXISTS `suggestions` (
  `id` bigint PRIMARY KEY AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `nickname` varchar(40) NOT NULL,
  `kind` varchar(10) NOT NULL CHECK (`kind` IN ('term', 'meaning')),
  `title` varchar(100) NOT NULL,
  `details` varchar(2000) NOT NULL,
  `view_count` bigint NOT NULL DEFAULT 0,
  `created_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `applied_term_id` bigint,
  `applied_at` timestamp(6) NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`applied_term_id`) REFERENCES `terms` (`id`) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS `suggestion_votes` (
  `suggestion_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`suggestion_id`, `user_id`),
  FOREIGN KEY (`suggestion_id`) REFERENCES `suggestions` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);

-- 등록 응답이 유실되어도 동일한 작성 요청으로 새 글을 만들지 않는다.
CREATE TABLE IF NOT EXISTS `suggestion_requests` (
  `user_id` bigint NOT NULL,
  `request_id` varchar(36) NOT NULL,
  `suggestion_id` bigint,
  PRIMARY KEY (`user_id`, `request_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`suggestion_id`) REFERENCES `suggestions` (`id`) ON DELETE SET NULL
);

-- 기존 글은 변경 이력이 없으므로 버전 0에서 시작한다.
CREATE TABLE IF NOT EXISTS `suggestion_revisions` (
  `suggestion_id` bigint PRIMARY KEY,
  `revision` bigint NOT NULL,
  FOREIGN KEY (`suggestion_id`) REFERENCES `suggestions` (`id`) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `suggestion_profiles` (
  `user_id` bigint PRIMARY KEY,
  `nickname` varchar(40) NOT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);

-- 글이 반영될 때 만들고 작성자가 확인하거나 반영이 취소되면 지운다.
CREATE TABLE IF NOT EXISTS `suggestion_notifications` (
  `suggestion_id` bigint PRIMARY KEY,
  FOREIGN KEY (`suggestion_id`) REFERENCES `suggestions` (`id`) ON DELETE CASCADE
);
