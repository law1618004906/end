-- Migration: add avatar column to User table
PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;

ALTER TABLE "User" ADD COLUMN "avatar" TEXT;

COMMIT;
PRAGMA foreign_keys=ON;
