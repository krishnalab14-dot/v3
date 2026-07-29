CREATE TABLE `result_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`result_header_id` integer NOT NULL,
	`event_type` text NOT NULL,
	`actor_id` integer,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`result_header_id`) REFERENCES `result_headers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `result_headers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`order_test_id` integer NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`entered_by` integer,
	`entered_at` text,
	`verified_by` integer,
	`verified_at` text,
	`approved_by` integer,
	`approved_at` text,
	`amended_by` integer,
	`amended_at` text,
	`amendment_reason` text,
	`is_amended` integer DEFAULT false NOT NULL,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_test_id`) REFERENCES `order_tests`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `result_headers_order_test_id_unique` ON `result_headers` (`order_test_id`);--> statement-breakpoint
CREATE TABLE `result_parameters` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`result_header_id` integer NOT NULL,
	`parameter_id` integer NOT NULL,
	`parameter_name` text NOT NULL,
	`parameter_code` text NOT NULL,
	`data_type` text NOT NULL,
	`value` text,
	`unit_name` text,
	`ref_low` text,
	`ref_high` text,
	`critical_low` text,
	`critical_high` text,
	`flag` text DEFAULT 'PENDING' NOT NULL,
	`options` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`result_header_id`) REFERENCES `result_headers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parameter_id`) REFERENCES `test_parameters`(`id`) ON UPDATE no action ON DELETE no action
);
