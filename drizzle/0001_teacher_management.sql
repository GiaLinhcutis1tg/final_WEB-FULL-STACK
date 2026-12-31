CREATE TABLE IF NOT EXISTS `teacher_users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(160) NOT NULL,
  `email` varchar(320) NOT NULL,
  `phoneNumber` varchar(32) NOT NULL,
  `address` varchar(500) NOT NULL,
  `identity` varchar(32) NOT NULL,
  `dob` varchar(10) NOT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'TEACHER',
  `isDeleted` boolean NOT NULL DEFAULT false,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `teacher_users_email_unique` (`email`)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `teacher_positions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(160) NOT NULL,
  `code` varchar(40) NOT NULL,
  `des` text NOT NULL,
  `isActive` boolean NOT NULL DEFAULT true,
  `isDeleted` boolean NOT NULL DEFAULT false,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `teacher_positions_code_unique` (`code`)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `teachers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `isActive` boolean NOT NULL DEFAULT true,
  `isDeleted` boolean NOT NULL DEFAULT false,
  `code` varchar(10) NOT NULL,
  `startDate` varchar(10) NOT NULL,
  `endDate` varchar(10) NULL,
  `degrees` json NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `teachers_userId_unique` (`userId`),
  UNIQUE KEY `teachers_code_unique` (`code`),
  CONSTRAINT `teachers_userId_fk` FOREIGN KEY (`userId`) REFERENCES `teacher_users` (`id`)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `teacher_position_assignments` (
  `teacherId` int NOT NULL,
  `positionId` int NOT NULL,
  PRIMARY KEY (`teacherId`, `positionId`),
  CONSTRAINT `teacher_assignment_teacher_fk` FOREIGN KEY (`teacherId`) REFERENCES `teachers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `teacher_assignment_position_fk` FOREIGN KEY (`positionId`) REFERENCES `teacher_positions` (`id`)
);
