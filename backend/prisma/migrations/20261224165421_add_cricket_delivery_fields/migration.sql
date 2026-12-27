-- AlterTable
ALTER TABLE `ball` ADD COLUMN `dismissedBatsman` VARCHAR(191) NULL,
    ADD COLUMN `extraType` VARCHAR(191) NULL,
    ADD COLUMN `isLegalDelivery` BOOLEAN NOT NULL DEFAULT true;
