-- AlterTable
ALTER TABLE "User"
ADD COLUMN "avatarUrl" TEXT,
ADD COLUMN "avatarPublicId" TEXT;

-- AlterTable
ALTER TABLE "Service"
ADD COLUMN "imageUrl" TEXT,
ADD COLUMN "imagePublicId" TEXT;
