CREATE TABLE `sample_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sample_id` integer NOT NULL,
	`event_type` text NOT NULL,
	`actor_id` integer,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`sample_id`) REFERENCES `samples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `samples` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`order_id` integer NOT NULL,
	`sid` text NOT NULL,
	`barcode` text,
	`sample_type_id` integer,
	`collection_date` text,
	`collected_by` integer,
	`received_date` text,
	`received_by` integer,
	`accepted_date` text,
	`accepted_by` integer,
	`rejected_date` text,
	`rejected_by` integer,
	`rejection_reason` text,
	`status` text DEFAULT 'PENDING_COLLECTION' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sample_type_id`) REFERENCES `sample_types`(`id`) ON UPDATE no action ON DELETE no action
);
