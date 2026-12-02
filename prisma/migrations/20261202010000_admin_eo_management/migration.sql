ALTER TABLE `User`
  ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE `EventOrganizer`
  ADD COLUMN `eoName` VARCHAR(191) NULL,
  ADD COLUMN `contactPerson` VARCHAR(191) NULL,
  ADD COLUMN `platformFeePercent` DOUBLE NULL DEFAULT 0,
  ADD COLUMN `notes` TEXT NULL;

UPDATE `EventOrganizer`
SET `eoName` = `organizationName`,
    `contactPerson` = `contactName`,
    `platformFeePercent` = COALESCE(`platformFeePercent`, 0);
