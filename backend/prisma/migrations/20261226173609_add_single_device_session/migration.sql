-- AlterTable
ALTER TABLE `user` ADD COLUMN `activeSessionId` VARCHAR(191) NULL,
    ADD COLUMN `sessionExpiresAt` DATETIME(3) NULL;
