-- AlterTable
ALTER TABLE `Document` ADD COLUMN `authorityName` VARCHAR(191) NULL,
    ADD COLUMN `deadlineDays` INT NULL,
    ADD COLUMN `dayType` VARCHAR(191) NULL DEFAULT 'businessDays';
