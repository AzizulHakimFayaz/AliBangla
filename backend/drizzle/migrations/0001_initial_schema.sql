-- AliBangla Initial MySQL 8.0.16+ / MariaDB 10.6+ Schema

CREATE TABLE IF NOT EXISTS categories (
  slug VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  display_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO categories (slug, name, display_order) VALUES
  ('leather-goods', 'Leather Goods', 1),
  ('jute-eco', 'Jute & Eco-Friendly', 2),
  ('handicrafts', 'Handicrafts & Home Decor', 3),
  ('ceramics', 'Ceramics & Tableware', 4),
  ('knitwear-apparel', 'Knitwear & Apparel', 5);

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  email_verified TINYINT(1) NOT NULL DEFAULT 0,
  role ENUM('buyer', 'seller', 'admin') NOT NULL DEFAULT 'buyer',
  full_name VARCHAR(160) NOT NULL,
  company_name VARCHAR(160) NULL,
  business_type ENUM('amazon_fba', 'shopify_dtc', 'etsy_artisan', 'boutique_retail', 'wholesaler', 'other') NULL,
  store_url VARCHAR(500) NULL,
  country CHAR(2) NOT NULL DEFAULT 'US',
  avatar_path VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME(3) NOT NULL,
  revoked_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_refresh_tokens_user (user_id),
  CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_tokens (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  purpose ENUM('email_verify', 'password_reset') NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_auth_tokens_user_purpose (user_id, purpose),
  CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS uploaded_files (
  id CHAR(36) PRIMARY KEY,
  owner_user_id CHAR(36) NOT NULL,
  purpose ENUM('product_image', 'verification_doc', 'walkthrough_video', 'rfq_reference', 'message_attachment', 'avatar') NOT NULL,
  visibility ENUM('public', 'private') NOT NULL,
  storage_path VARCHAR(500) NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  ticket_jti CHAR(36) NULL UNIQUE,
  attached_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_uploads_owner (owner_user_id, purpose),
  INDEX idx_uploads_orphans (attached_at, created_at),
  CONSTRAINT fk_uploads_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seller_profiles (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  business_name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  supplier_type ENUM('direct_factory', 'artisan_workshop', 'buying_house', 'wholesale_exporter') NOT NULL DEFAULT 'direct_factory',
  city VARCHAR(100) NOT NULL,
  factory_address TEXT NULL,
  bio TEXT NULL,
  phone_number VARCHAR(32) NULL,
  whatsapp_number VARCHAR(32) NULL,
  show_contact_publicly TINYINT(1) NOT NULL DEFAULT 1,
  phone_verified TINYINT(1) NOT NULL DEFAULT 0,
  year_established SMALLINT UNSIGNED NULL,
  employee_count_range ENUM('1-10', '11-50', '51-200', '200+') NULL,
  monthly_capacity VARCHAR(120) NULL,
  export_port VARCHAR(120) NULL,
  erc_verified TINYINT(1) NOT NULL DEFAULT 0,
  oem_capabilities JSON NOT NULL,
  export_experience TINYINT(1) NOT NULL DEFAULT 0,
  certifications JSON NOT NULL,
  verification_code VARCHAR(16) NOT NULL,
  verification_level TINYINT UNSIGNED NOT NULL DEFAULT 0,
  walkthrough_video_path VARCHAR(500) NULL,
  avg_response_minutes INT UNSIGNED NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_seller_verification_code (verification_code),
  INDEX idx_seller_published_level (is_published, verification_level),
  CONSTRAINT chk_verification_level CHECK (verification_level BETWEEN 0 AND 3),
  CONSTRAINT fk_seller_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS verification_docs (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  doc_type ENUM('nid', 'trade_license', 'bin_tin', 'erc', 'walkthrough_video') NOT NULL,
  storage_path VARCHAR(500) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  reviewer_notes TEXT NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_vdocs_seller_status (seller_id, status),
  INDEX idx_vdocs_status_created (status, created_at),
  CONSTRAINT fk_vdocs_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_vdocs_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(280) NOT NULL UNIQUE,
  category_slug VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  materials VARCHAR(500) NOT NULL,
  moq INT UNSIGNED NOT NULL,
  min_price_usd DECIMAL(10,2) NULL,
  max_price_usd DECIMAL(10,2) NULL,
  price_basis ENUM('EXW', 'FOB', 'CNF', 'DDP') NOT NULL DEFAULT 'FOB',
  lead_time_days INT UNSIGNED NOT NULL,
  sample_available TINYINT(1) NOT NULL DEFAULT 1,
  sample_price_usd DECIMAL(10,2) NULL,
  custom_branding TINYINT(1) NOT NULL DEFAULT 0,
  order_mode ENUM('ready_to_ship', 'made_to_order') NOT NULL DEFAULT 'made_to_order',
  images JSON NOT NULL,
  status ENUM('draft', 'active', 'archived', 'suspended') NOT NULL DEFAULT 'draft',
  moderation_notes TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_products_seller_status (seller_id, status),
  INDEX idx_products_category_status (category_slug, status),
  INDEX idx_products_price_moq (status, min_price_usd, moq),
  FULLTEXT INDEX idx_products_ft (title, materials, description),
  CONSTRAINT chk_products_moq CHECK (moq > 0),
  CONSTRAINT chk_products_lead_time CHECK (lead_time_days > 0),
  CONSTRAINT chk_products_sample_price CHECK (sample_price_usd IS NULL OR sample_price_usd >= 0),
  CONSTRAINT fk_products_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_products_category FOREIGN KEY (category_slug) REFERENCES categories(slug) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_price_tiers (
  id CHAR(36) PRIMARY KEY,
  product_id CHAR(36) NOT NULL,
  min_qty INT UNSIGNED NOT NULL,
  max_qty INT UNSIGNED NULL,
  unit_price_usd DECIMAL(10,2) NOT NULL,
  UNIQUE KEY uq_product_min_qty (product_id, min_qty),
  CONSTRAINT chk_tier_qty CHECK (min_qty > 0 AND (max_qty IS NULL OR max_qty >= min_qty)),
  CONSTRAINT chk_tier_price CHECK (unit_price_usd > 0),
  CONSTRAINT fk_tiers_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_products (
  buyer_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (buyer_id, product_id),
  CONSTRAINT fk_saved_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rfqs (
  id CHAR(36) PRIMARY KEY,
  buyer_id CHAR(36) NOT NULL,
  rfq_type ENUM('direct', 'open') NOT NULL,
  target_seller_id CHAR(36) NULL,
  product_id CHAR(36) NULL,
  title VARCHAR(255) NOT NULL,
  category_slug VARCHAR(64) NOT NULL,
  target_qty INT UNSIGNED NOT NULL,
  target_price_usd DECIMAL(10,2) NULL,
  preferred_price_basis ENUM('EXW', 'FOB', 'CNF', 'DDP') NOT NULL DEFAULT 'FOB',
  destination_zip VARCHAR(20) NOT NULL,
  requirements TEXT NOT NULL,
  reference_images JSON NOT NULL,
  status ENUM('open', 'quoted', 'closed') NOT NULL DEFAULT 'open',
  accepted_quote_id CHAR(36) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_rfqs_buyer (buyer_id, created_at),
  INDEX idx_rfqs_open_feed (rfq_type, status, category_slug, created_at),
  INDEX idx_rfqs_target_seller (target_seller_id, created_at),
  CONSTRAINT chk_rfq_qty CHECK (target_qty > 0),
  CONSTRAINT chk_rfq_target_price CHECK (target_price_usd IS NULL OR target_price_usd > 0),
  CONSTRAINT fk_rfqs_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rfqs_target_seller FOREIGN KEY (target_seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rfqs_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  CONSTRAINT fk_rfqs_category FOREIGN KEY (category_slug) REFERENCES categories(slug) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rfq_quotes (
  id CHAR(36) PRIMARY KEY,
  rfq_id CHAR(36) NOT NULL,
  seller_id CHAR(36) NOT NULL,
  quoted_unit_price_usd DECIMAL(10,2) NOT NULL,
  price_basis ENUM('EXW', 'FOB', 'CNF', 'DDP') NOT NULL DEFAULT 'FOB',
  moq INT UNSIGNED NOT NULL,
  lead_time_days INT UNSIGNED NOT NULL,
  shipping_estimate_usd DECIMAL(10,2) NULL,
  notes TEXT NULL,
  status ENUM('sent', 'accepted', 'declined') NOT NULL DEFAULT 'sent',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_quote_rfq_seller (rfq_id, seller_id),
  INDEX idx_quotes_seller (seller_id),
  CONSTRAINT chk_quote_vals CHECK (quoted_unit_price_usd > 0 AND moq > 0 AND lead_time_days > 0),
  CONSTRAINT chk_quote_shipping CHECK (shipping_estimate_usd IS NULL OR shipping_estimate_usd >= 0),
  CONSTRAINT fk_quotes_rfq FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE CASCADE,
  CONSTRAINT fk_quotes_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversations (
  id CHAR(36) PRIMARY KEY,
  buyer_id CHAR(36) NOT NULL,
  seller_id CHAR(36) NOT NULL,
  rfq_id CHAR(36) NULL,
  product_id CHAR(36) NULL,
  rfq_key CHAR(36) NOT NULL DEFAULT '',
  last_message_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_conversation (buyer_id, seller_id, rfq_key),
  INDEX idx_conv_buyer (buyer_id, last_message_at),
  INDEX idx_conv_seller (seller_id, last_message_at),
  CONSTRAINT fk_conv_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_conv_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_conv_rfq FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE SET NULL,
  CONSTRAINT fk_conv_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
  id CHAR(36) PRIMARY KEY,
  seq BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversation_id CHAR(36) NOT NULL,
  sender_id CHAR(36) NOT NULL,
  body TEXT NOT NULL,
  attachments JSON NOT NULL,
  read_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_messages_seq (seq),
  INDEX idx_messages_conv_seq (conversation_id, seq),
  INDEX idx_messages_unread (conversation_id, read_at),
  CONSTRAINT fk_messages_conv FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Official Facebook Page Auto-Sync Connections & Detected Sales Posts
CREATE TABLE IF NOT EXISTS facebook_connections (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL UNIQUE,
  page_id VARCHAR(64) NOT NULL,
  page_name VARCHAR(200) NOT NULL,
  page_access_token_enc TEXT NOT NULL,
  auto_sync_enabled TINYINT(1) NOT NULL DEFAULT 1,
  last_synced_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_fb_conn_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS facebook_imported_posts (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  fb_post_id VARCHAR(120) NOT NULL,
  raw_message TEXT NOT NULL,
  raw_image_urls JSON NOT NULL,
  extracted_data JSON NOT NULL,
  status ENUM('detected', 'imported', 'ignored') NOT NULL DEFAULT 'detected',
  product_id CHAR(36) NULL,
  posted_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_fb_seller_post (seller_id, fb_post_id),
  INDEX idx_fb_posts_seller_status (seller_id, status),
  CONSTRAINT fk_fb_posts_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_fb_posts_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
