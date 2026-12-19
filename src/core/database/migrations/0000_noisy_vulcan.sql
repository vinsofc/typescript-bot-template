CREATE TABLE `cooldowns` (
	`userId` text NOT NULL,
	`slashId` text NOT NULL,
	`expiration` integer NOT NULL,
	PRIMARY KEY(`userId`, `slashId`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cooldowns_slashId_unique` ON `cooldowns` (`slashId`);