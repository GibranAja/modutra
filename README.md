# ModuTra - Personal Money Tracker

A comprehensive personal finance management application built with Vue.js 3 and Node.js/Express.

![ModuTra](https://via.placeholder.com/800x400/083433/d99a48?text=ModuTra+-+Money+Tracker)

## 🎯 Overview

ModuTra is a feature-rich personal money tracking application designed to help you manage your finances effectively. Track your income and expenses, set budgets, manage multiple accounts, and gain insights through detailed reports and visualizations.

## ✨ Features

### Core Features
- **Transaction Management**: Track income and expenses with categories, accounts, and notes
- **Budget Planning**: Set monthly/yearly budgets by category with progress tracking
- **Account Management**: Manage multiple accounts (cash, bank, credit cards, e-wallets)
- **Category Organization**: Custom categories with icons and colors
- **Recurring Transactions**: Automate regular income and expenses
- **Reports & Analytics**: Visual reports with charts and trends

### UX Features
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Dark Mode Ready**: Architecture prepared for dark theme (coming soon)
- **Real-time Notifications**: Toast notifications for user feedback
- **Smooth Animations**: Page transitions following UX best practices
- **Keyboard Navigation**: Accessible keyboard shortcuts

## 🛠️ Tech Stack

### Frontend
- **Vue.js 3.4** - Progressive JavaScript framework
- **Pinia 2.1** - State management
- **Vue Router 4.2** - Client-side routing
- **Vite 5.0** - Build tool and dev server
- **Chart.js** - Data visualization
- **SCSS** - Styling with variables and mixins
- **date-fns** - Date manipulation
- **Axios** - HTTP client

### Backend
- **Node.js** - Runtime environment
- **Express 4.18** - Web framework
- **MySQL** - Relational database
- **mysql2** - MySQL driver with promises
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing
- **express-validator** - Input validation

### Design System
- **Typography**: Montserrat (75%), Bitter (25%)
- **Colors**: Primary #083433, Accent #d99a48, Ivory #fdfbf7
- **Icons**: Font Awesome 6

## 📁 Project Structure

```
modutra/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── database/        # Database connection & migrations
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   └── server.js        # Entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── assets/scss/     # SCSS styles and variables
│   │   ├── components/      # Reusable Vue components
│   │   │   ├── budgets/     # Budget-related components
│   │   │   ├── charts/      # Chart components
│   │   │   ├── common/      # Common/shared components
│   │   │   ├── layout/      # Layout components
│   │   │   ├── transactions/# Transaction components
│   │   │   └── ui/          # Base UI components
│   │   ├── router/          # Vue Router configuration
│   │   ├── services/        # API services
│   │   ├── stores/          # Pinia stores
│   │   └── views/           # Page components
│   ├── index.html
│   └── package.json
│
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8.0+
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

4. Update the `.env` file with your database credentials:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=modutra
   PORT=3000
   ```

5. Create the database:
   ```bash
   mysql -u root -p -e "CREATE DATABASE modutra"
   ```

6. Run migrations:
   ```bash
   npm run migrate
   ```

7. (Optional) Seed the database with sample data:
   ```bash
   npm run seed
   ```

8. Start the server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173`

## 📝 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Endpoints

#### Transactions
- `GET /transactions` - Get all transactions
- `GET /transactions/:id` - Get transaction by ID
- `POST /transactions` - Create transaction
- `PUT /transactions/:id` - Update transaction
- `DELETE /transactions/:id` - Delete transaction

#### Categories
- `GET /categories` - Get all categories
- `GET /categories/:id` - Get category by ID
- `POST /categories` - Create category
- `PUT /categories/:id` - Update category
- `DELETE /categories/:id` - Delete category

#### Accounts
- `GET /accounts` - Get all accounts
- `GET /accounts/:id` - Get account by ID
- `POST /accounts` - Create account
- `PUT /accounts/:id` - Update account
- `DELETE /accounts/:id` - Delete account

#### Budgets
- `GET /budgets` - Get all budgets
- `GET /budgets/:id` - Get budget by ID
- `POST /budgets` - Create budget
- `PUT /budgets/:id` - Update budget
- `DELETE /budgets/:id` - Delete budget

#### Recurring Transactions
- `GET /recurring` - Get all recurring transactions
- `GET /recurring/:id` - Get by ID
- `POST /recurring` - Create recurring
- `PUT /recurring/:id` - Update recurring
- `DELETE /recurring/:id` - Delete recurring

#### Reports
- `GET /reports/summary` - Get financial summary
- `GET /reports/spending` - Get spending by category
- `GET /reports/trends` - Get income/expense trends

#### Settings
- `GET /settings` - Get user settings
- `PUT /settings` - Update settings

#### Export
- `GET /export/csv` - Export transactions as CSV
- `GET /export/json` - Export all data as JSON

## 🎨 Design Principles

### UX Laws Applied

1. **Hick's Law**: Limited options in navigation and forms
2. **Fitts's Law**: Large touch targets for important actions
3. **Doherty Threshold**: Loading states and animations < 400ms
4. **Miller's Law**: Information chunked in groups of 7±2
5. **Aesthetic-Usability Effect**: Clean, professional visual design
6. **Jakob's Law**: Familiar patterns from other finance apps

### Color Usage
- **60%** Ivory White (#fdfbf7) - Background
- **30%** Primary (#083433) - Main content, headers
- **10%** Accent (#d99a48) - CTAs, highlights

### Typography
- **Montserrat** (75%) - Body text, labels, descriptions
- **Bitter** (25%) - Headings, amounts, important numbers

## 📄 License

This project is created for educational purposes.

## 🤝 Contributing

This is a personal project for learning purposes. Contributions, issues, and feature requests are welcome!

---

Made with ❤️ using Vue.js and Node.js
