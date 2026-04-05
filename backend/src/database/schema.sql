-- =====================================================
-- MODUTRA - Personal Money Tracker Database Schema
-- MySQL Database Schema with Full Relational Structure
-- =====================================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS modutra
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE modutra;

-- =====================================================
-- ACCOUNTS TABLE
-- Stores financial accounts (bank, cash, credit card)
-- =====================================================
CREATE TABLE IF NOT EXISTS accounts (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    type ENUM('bank', 'cash', 'credit_card', 'e_wallet', 'investment', 'savings', 'other') NOT NULL DEFAULT 'bank',
    currency VARCHAR(3) NOT NULL DEFAULT 'IDR',
    initial_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    current_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    color VARCHAR(7) DEFAULT '#083433',
    icon VARCHAR(50) DEFAULT 'fa-wallet',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_accounts_type (type),
    INDEX idx_accounts_active (is_active),
    INDEX idx_accounts_order (display_order)
) ENGINE=InnoDB;

-- =====================================================
-- CATEGORIES TABLE
-- Hierarchical category system for transactions
-- =====================================================
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    type ENUM('income', 'expense') NOT NULL,
    parent_id VARCHAR(36) DEFAULT NULL,
    icon VARCHAR(50) NOT NULL DEFAULT 'fa-tag',
    color VARCHAR(7) DEFAULT '#083433',
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_categories_type (type),
    INDEX idx_categories_parent (parent_id),
    INDEX idx_categories_active (is_active),
    INDEX idx_categories_order (display_order),

    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- TRANSACTIONS TABLE
-- Core transaction records with full audit trail
-- =====================================================
CREATE TABLE IF NOT EXISTS transactions (
    id VARCHAR(36) PRIMARY KEY,
    type ENUM('income', 'expense', 'transfer') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    description VARCHAR(255),
    notes TEXT,

    -- Relationships
    account_id VARCHAR(36) NOT NULL,
    category_id VARCHAR(36),
    to_account_id VARCHAR(36) DEFAULT NULL,
    recurring_id VARCHAR(36) DEFAULT NULL,

    -- Date information
    transaction_date DATE NOT NULL,
    transaction_time TIME DEFAULT NULL,

    -- Running balance snapshot
    balance_after DECIMAL(15, 2),

    -- Metadata
    tags JSON,
    attachments JSON,
    is_reconciled BOOLEAN NOT NULL DEFAULT FALSE,
    is_pending BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    -- Indexes for common queries
    INDEX idx_transactions_date (transaction_date),
    INDEX idx_transactions_type (type),
    INDEX idx_transactions_account (account_id),
    INDEX idx_transactions_category (category_id),
    INDEX idx_transactions_recurring (recurring_id),
    INDEX idx_transactions_month (transaction_date),
    INDEX idx_transactions_reconciled (is_reconciled),

    -- Composite indexes for reporting
    INDEX idx_transactions_date_type (transaction_date, type),
    INDEX idx_transactions_account_date (account_id, transaction_date),
    INDEX idx_transactions_category_date (category_id, transaction_date),

    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (to_account_id) REFERENCES accounts(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- BUDGETS TABLE
-- Monthly/yearly budget definitions per category
-- =====================================================
CREATE TABLE IF NOT EXISTS budgets (
    id VARCHAR(36) PRIMARY KEY,
    category_id VARCHAR(36) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    period_type ENUM('monthly', 'yearly', 'weekly', 'custom') NOT NULL DEFAULT 'monthly',

    -- For custom periods
    start_date DATE,
    end_date DATE,

    -- Monthly/yearly specific fields
    budget_month INT,
    budget_year INT NOT NULL,

    -- Alert thresholds (percentage)
    warning_threshold INT NOT NULL DEFAULT 80,
    critical_threshold INT NOT NULL DEFAULT 100,

    -- Rollover settings
    allow_rollover BOOLEAN NOT NULL DEFAULT FALSE,
    rollover_amount DECIMAL(15, 2) DEFAULT 0.00,

    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_budgets_category (category_id),
    INDEX idx_budgets_period (budget_year, budget_month),
    INDEX idx_budgets_active (is_active),
    INDEX idx_budgets_dates (start_date, end_date),

    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- RECURRING TRANSACTIONS TABLE
-- Template for recurring transaction generation
-- =====================================================
CREATE TABLE IF NOT EXISTS recurring_transactions (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('income', 'expense', 'transfer') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    description VARCHAR(255),

    -- Relationships
    account_id VARCHAR(36) NOT NULL,
    category_id VARCHAR(36),
    to_account_id VARCHAR(36) DEFAULT NULL,

    -- Recurrence pattern
    frequency ENUM('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly') NOT NULL,
    interval_value INT NOT NULL DEFAULT 1,

    -- Schedule
    start_date DATE NOT NULL,
    end_date DATE DEFAULT NULL,
    next_occurrence DATE NOT NULL,
    last_generated DATE DEFAULT NULL,

    -- Day specifications
    day_of_week INT,
    day_of_month INT,
    month_of_year INT,

    -- Status
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    auto_create BOOLEAN NOT NULL DEFAULT TRUE,
    remind_days_before INT DEFAULT 0,

    -- Statistics
    total_generated INT NOT NULL DEFAULT 0,
    total_amount_generated DECIMAL(15, 2) NOT NULL DEFAULT 0.00,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_recurring_next (next_occurrence),
    INDEX idx_recurring_active (is_active),
    INDEX idx_recurring_account (account_id),
    INDEX idx_recurring_category (category_id),

    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE RESTRICT,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (to_account_id) REFERENCES accounts(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- SETTINGS TABLE
-- Application settings and preferences
-- =====================================================
CREATE TABLE IF NOT EXISTS settings (
    id VARCHAR(36) PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT,
    setting_type ENUM('string', 'number', 'boolean', 'json') NOT NULL DEFAULT 'string',
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    description VARCHAR(255),
    is_system BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_settings_key (setting_key),
    INDEX idx_settings_category (category)
) ENGINE=InnoDB;

-- =====================================================
-- BUDGET ALERTS TABLE
-- Historical record of budget alerts triggered
-- =====================================================
CREATE TABLE IF NOT EXISTS budget_alerts (
    id VARCHAR(36) PRIMARY KEY,
    budget_id VARCHAR(36) NOT NULL,
    alert_type ENUM('warning', 'critical', 'exceeded') NOT NULL,
    percentage_used DECIMAL(5, 2) NOT NULL,
    amount_used DECIMAL(15, 2) NOT NULL,
    budget_amount DECIMAL(15, 2) NOT NULL,
    message TEXT,
    is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    dismissed_at TIMESTAMP NULL,

    INDEX idx_alerts_budget (budget_id),
    INDEX idx_alerts_type (alert_type),
    INDEX idx_alerts_dismissed (is_dismissed),
    INDEX idx_alerts_triggered (triggered_at),

    FOREIGN KEY (budget_id) REFERENCES budgets(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- MONTHLY SUMMARIES TABLE
-- Pre-calculated monthly aggregates for performance
-- =====================================================
CREATE TABLE IF NOT EXISTS monthly_summaries (
    id VARCHAR(36) PRIMARY KEY,
    summary_year INT NOT NULL,
    summary_month INT NOT NULL,
    account_id VARCHAR(36),

    total_income DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    total_expense DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    net_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,

    transaction_count INT NOT NULL DEFAULT 0,
    income_count INT NOT NULL DEFAULT 0,
    expense_count INT NOT NULL DEFAULT 0,

    opening_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    closing_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,

    category_breakdown JSON,
    daily_breakdown JSON,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uk_monthly_summary (summary_year, summary_month, account_id),
    INDEX idx_summary_period (summary_year, summary_month),
    INDEX idx_summary_account (account_id),

    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- TAGS TABLE
-- Flexible tagging system for transactions
-- =====================================================
CREATE TABLE IF NOT EXISTS tags (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    color VARCHAR(7) DEFAULT '#083433',
    usage_count INT NOT NULL DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_tags_name (name),
    INDEX idx_tags_usage (usage_count DESC)
) ENGINE=InnoDB;

-- =====================================================
-- TRANSACTION TAGS JUNCTION TABLE
-- Many-to-many relationship between transactions and tags
-- =====================================================
CREATE TABLE IF NOT EXISTS transaction_tags (
    transaction_id VARCHAR(36) NOT NULL,
    tag_id VARCHAR(36) NOT NULL,

    PRIMARY KEY (transaction_id, tag_id),

    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB;
