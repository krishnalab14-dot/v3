CREATE TABLE `report_dispatches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`report_id` integer NOT NULL,
	`dispatch_mode` text NOT NULL,
	`recipient` text,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`sent_at` text,
	`delivered_at` text,
	`error_message` text,
	`reference_id` text,
	`created_by` integer,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `report_sections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`report_id` integer NOT NULL,
	`section_name` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `report_snapshots` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`report_id` integer NOT NULL,
	`snapshot_type` text NOT NULL,
	`snapshot_data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_by` integer,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `report_templates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`name` text NOT NULL,
	`code` text NOT NULL,
	`description` text,
	`header_html` text,
	`footer_html` text,
	`logo_url` text,
	`show_header` integer DEFAULT true NOT NULL,
	`show_footer` integer DEFAULT true NOT NULL,
	`show_barcode` integer DEFAULT true NOT NULL,
	`show_signature` integer DEFAULT true NOT NULL,
	`paper_size` text DEFAULT 'A4' NOT NULL,
	`orientation` text DEFAULT 'PORTRAIT' NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`order_id` integer NOT NULL,
	`report_no` text NOT NULL,
	`template_id` integer,
	`status` text DEFAULT 'DRAFT' NOT NULL,
	`is_partial` integer DEFAULT false NOT NULL,
	`generated_by` integer,
	`generated_at` text,
	`finalized_by` integer,
	`finalized_at` text,
	`dispatched_by` integer,
	`dispatched_at` text,
	`amended_by` integer,
	`amended_at` text,
	`amendment_reason` text,
	`is_amended` integer DEFAULT false NOT NULL,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `report_templates`(`id`) ON UPDATE no action ON DELETE no action
);
