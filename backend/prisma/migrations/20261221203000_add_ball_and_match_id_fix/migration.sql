-- CreateTable
CREATE TABLE `Ball` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `matchId` VARCHAR(191) NOT NULL,
    `seq` INTEGER NOT NULL,
    `innings` INTEGER NOT NULL,
    `over` INTEGER NOT NULL,
    `ballNumber` INTEGER NOT NULL,
    `batsman` VARCHAR(191) NOT NULL,
    `bowler` VARCHAR(191) NOT NULL,
    `runs` INTEGER NOT NULL DEFAULT 0,
    `extras` INTEGER NOT NULL DEFAULT 0,
    `totalRuns` INTEGER NOT NULL,
    `isWicket` BOOLEAN NOT NULL DEFAULT false,
    `wicketType` VARCHAR(191) NULL,
    `commentary` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Ball_matchId_innings_over_idx`(`matchId`, `innings`, `over`),
    UNIQUE INDEX `Ball_matchId_seq_key`(`matchId`, `seq`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Ball`
ADD CONSTRAINT `Ball_matchId_fkey`
FOREIGN KEY (`matchId`) REFERENCES `match`(`id`)
ON DELETE CASCADE ON UPDATE CASCADE;
