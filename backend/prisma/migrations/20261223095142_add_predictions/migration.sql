-- CreateTable
CREATE TABLE `prediction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` VARCHAR(191) NOT NULL,
    `matchId` VARCHAR(191) NOT NULL,
    `innings` INTEGER NOT NULL,
    `over` INTEGER NOT NULL,
    `bucket` VARCHAR(191) NOT NULL,
    `points` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `prediction_matchId_innings_over_idx`(`matchId`, `innings`, `over`),
    UNIQUE INDEX `prediction_userId_matchId_innings_over_key`(`userId`, `matchId`, `innings`, `over`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `prediction` ADD CONSTRAINT `prediction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prediction` ADD CONSTRAINT `prediction_matchId_fkey` FOREIGN KEY (`matchId`) REFERENCES `match`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
