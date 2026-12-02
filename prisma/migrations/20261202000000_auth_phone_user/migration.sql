ALTER TABLE `User`
  ADD COLUMN `fullName` VARCHAR(191) NULL,
  ADD COLUMN `passwordHash` VARCHAR(191) NULL;

UPDATE `User`
SET `fullName` = COALESCE(`name`, 'Pengguna'),
    `passwordHash` = COALESCE(`password`, '');

UPDATE `User`
SET `phone` = CONCAT('628', LPAD(RIGHT(MD5(`id`), 10), 10, '0'))
WHERE `phone` IS NULL OR TRIM(`phone`) = '';

ALTER TABLE `User`
  MODIFY COLUMN `fullName` VARCHAR(191) NOT NULL,
  MODIFY COLUMN `passwordHash` VARCHAR(191) NOT NULL,
  MODIFY COLUMN `phone` VARCHAR(20) NOT NULL,
  MODIFY COLUMN `email` VARCHAR(191) NULL;

ALTER TABLE `User`
  ADD UNIQUE INDEX `User_phone_key` (`phone`);

ALTER TABLE `User`
  DROP COLUMN `name`,
  DROP COLUMN `password`;
