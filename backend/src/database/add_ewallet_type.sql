-- Migration: Add e_wallet to accounts type ENUM
-- Run this if the database already exists

ALTER TABLE accounts
MODIFY COLUMN type ENUM('bank', 'cash', 'credit_card', 'e_wallet', 'investment', 'savings', 'other') NOT NULL DEFAULT 'bank';
