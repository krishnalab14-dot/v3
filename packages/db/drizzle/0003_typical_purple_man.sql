CREATE TABLE `order_tests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`test_master_id` integer NOT NULL,
	`test_name` text NOT NULL,
	`test_code` text NOT NULL,
	`department` text,
	`sample_type_id` integer,
	`price` real DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`test_master_id`) REFERENCES `test_masters`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`visit_id` integer NOT NULL,
	`patient_id` integer NOT NULL,
	`sid` text NOT NULL,
	`order_date` text DEFAULT '(datetime(''now''))' NOT NULL,
	`referral_partner_id` integer,
	`doctor_name` text,
	`department` text,
	`sample_type_id` integer,
	`billing_total` real DEFAULT 0 NOT NULL,
	`discount_amount` real DEFAULT 0 NOT NULL,
	`net_amount` real DEFAULT 0 NOT NULL,
	`payment_status` text DEFAULT 'PENDING' NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`visit_id`) REFERENCES `visits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`referral_partner_id`) REFERENCES `referral_partners`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sample_type_id`) REFERENCES `sample_types`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_sid_unique` ON `orders` (`sid`);--> statement-breakpoint
CREATE TABLE `patients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`patient_id` text NOT NULL,
	`name` text NOT NULL,
	`age` integer,
	`dob` text,
	`gender` text,
	`blood_group` text,
	`email` text,
	`phone` text,
	`mobile` text,
	`address` text,
	`city` text,
	`state` text,
	`pincode` text,
	`aadhaar_no` text,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `routing_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`order_test_id` integer,
	`from_department` text,
	`to_department` text,
	`routed_by` integer,
	`routed_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`order_test_id`) REFERENCES `order_tests`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sid_sequences` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`department_code` text NOT NULL,
	`prefix` text NOT NULL,
	`year` text NOT NULL,
	`last_sequence` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `visits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tenant_id` integer NOT NULL,
	`patient_id` integer NOT NULL,
	`visit_no` text NOT NULL,
	`visit_date` text DEFAULT '(datetime(''now''))' NOT NULL,
	`referral_partner_id` integer,
	`doctor_name` text,
	`department` text,
	`notes` text,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`created_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	`updated_at` text DEFAULT '(datetime(''now''))' NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`referral_partner_id`) REFERENCES `referral_partners`(`id`) ON UPDATE no action ON DELETE no action
);
