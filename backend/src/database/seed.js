import { v4 as uuidv4 } from 'uuid';
import { query } from './connection.js';
import dotenv from 'dotenv';

dotenv.config();

const seed = async () => {
  console.log('🌱 Starting database seeding...\n');

  try {
    // Seed default accounts
    const defaultAccountId = uuidv4();
    const savingsAccountId = uuidv4();

    await query(`
      INSERT INTO accounts (id, name, type, currency, initial_balance, current_balance, color, icon, display_order)
      VALUES
        (?, 'Main Wallet', 'cash', 'IDR', 0, 0, '#083433', 'fa-wallet', 1),
        (?, 'Savings Account', 'savings', 'IDR', 0, 0, '#d99a48', 'fa-piggy-bank', 2)
      ON DUPLICATE KEY UPDATE name = VALUES(name)
    `, [defaultAccountId, savingsAccountId]);
    console.log('✅ Default accounts created');

    // Seed default expense categories
    const expenseCategories = [
      { name: 'Food & Dining', icon: 'fa-utensils', color: '#e74c3c' },
      { name: 'Transportation', icon: 'fa-car', color: '#3498db' },
      { name: 'Shopping', icon: 'fa-shopping-bag', color: '#9b59b6' },
      { name: 'Bills & Utilities', icon: 'fa-file-invoice-dollar', color: '#f39c12' },
      { name: 'Entertainment', icon: 'fa-film', color: '#1abc9c' },
      { name: 'Healthcare', icon: 'fa-heartbeat', color: '#e91e63' },
      { name: 'Education', icon: 'fa-graduation-cap', color: '#2196f3' },
      { name: 'Personal Care', icon: 'fa-spa', color: '#ff9800' },
      { name: 'Groceries', icon: 'fa-shopping-cart', color: '#4caf50' },
      { name: 'Subscriptions', icon: 'fa-repeat', color: '#673ab7' },
      { name: 'Gifts & Donations', icon: 'fa-gift', color: '#ff5722' },
      { name: 'Other Expenses', icon: 'fa-ellipsis-h', color: '#607d8b' }
    ];

    for (const cat of expenseCategories) {
      await query(`
        INSERT INTO categories (id, name, type, icon, color, is_system, display_order)
        VALUES (?, ?, 'expense', ?, ?, TRUE, ?)
        ON DUPLICATE KEY UPDATE name = VALUES(name)
      `, [uuidv4(), cat.name, cat.icon, cat.color, expenseCategories.indexOf(cat) + 1]);
    }
    console.log('✅ Expense categories created');

    // Seed default income categories
    const incomeCategories = [
      { name: 'Salary', icon: 'fa-briefcase', color: '#27ae60' },
      { name: 'Freelance', icon: 'fa-laptop-code', color: '#3498db' },
      { name: 'Investments', icon: 'fa-chart-line', color: '#9b59b6' },
      { name: 'Business', icon: 'fa-store', color: '#e67e22' },
      { name: 'Gifts Received', icon: 'fa-gift', color: '#e91e63' },
      { name: 'Refunds', icon: 'fa-undo', color: '#00bcd4' },
      { name: 'Other Income', icon: 'fa-plus-circle', color: '#607d8b' }
    ];

    for (const cat of incomeCategories) {
      await query(`
        INSERT INTO categories (id, name, type, icon, color, is_system, display_order)
        VALUES (?, ?, 'income', ?, ?, TRUE, ?)
        ON DUPLICATE KEY UPDATE name = VALUES(name)
      `, [uuidv4(), cat.name, cat.icon, cat.color, incomeCategories.indexOf(cat) + 1]);
    }
    console.log('✅ Income categories created');

    // Seed default settings
    const defaultSettings = [
      { key: 'currency', value: 'IDR', type: 'string', category: 'general', description: 'Default currency' },
      { key: 'locale', value: 'id-ID', type: 'string', category: 'general', description: 'Locale for formatting' },
      { key: 'dateFormat', value: 'DD/MM/YYYY', type: 'string', category: 'display', description: 'Date format' },
      { key: 'weekStartsOn', value: '1', type: 'number', category: 'display', description: 'Week start day (0=Sun, 1=Mon)' },
      { key: 'showRunningBalance', value: 'true', type: 'boolean', category: 'display', description: 'Show running balance in transactions' },
      { key: 'defaultAccountId', value: defaultAccountId, type: 'string', category: 'defaults', description: 'Default account for new transactions' },
      { key: 'budgetWarningThreshold', value: '80', type: 'number', category: 'budget', description: 'Budget warning threshold percentage' },
      { key: 'budgetCriticalThreshold', value: '100', type: 'number', category: 'budget', description: 'Budget critical threshold percentage' },
      { key: 'enableRecurringNotifications', value: 'true', type: 'boolean', category: 'notifications', description: 'Enable recurring transaction notifications' },
      { key: 'theme', value: 'light', type: 'string', category: 'appearance', description: 'Application theme' }
    ];

    for (const setting of defaultSettings) {
      await query(`
        INSERT INTO settings (id, setting_key, setting_value, setting_type, category, description, is_system)
        VALUES (?, ?, ?, ?, ?, ?, TRUE)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
      `, [uuidv4(), setting.key, setting.value, setting.type, setting.category, setting.description]);
    }
    console.log('✅ Default settings created');

    console.log('\n✨ Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }

  process.exit(0);
};

seed();
