# StoreRate - Store Rating & Approval Platform

StoreRate is a modern, responsive, and secure web application that allows customers to discover, search, and rate local shops. It features a complete store registration approval system where new store owners can submit applications, and system administrators can review and approve or reject them.

The application is built with a decoupled architecture consisting of an Express/Sequelize backend and a Vite/React frontend, styled with premium glassmorphism layouts and optimized for both desktop and mobile viewports. The frontend has been fully migrated to standard ES6 JavaScript and JSX.

---

## 🚀 Implemented Features

### 👤 1. Normal User (Customer)
* **Explore & Rate Registered Stores:** Browse all registered shops, see their overall average rating, and see your personal rating.
* **Interactive Star Rating Modal:** Click to submit a 1-5 star review or modify your existing rating. Recalculates store stats in real-time.
* **Search & Sort:** Search listings by store name or address, and sort results dynamically.

### 🏪 2. Store Owner
* **Owner Dashboard Stats:** Access your store details, check your real-time average rating, and track total customer reviews.
* **Customer Feedback Directory:** View detailed records of customers who rated your store (Name, Email, Address, and Rating given) with sorting support.

### 🛡️ 3. System Administrator
* **Overview & Statistics:** Monitor the total number of registered users, listed stores, and submitted ratings.
* **User & Store Directories:** Create new customer/administrator accounts, register new store listings, and view full user profiles.
* **Store Applications Tab:** View and moderate store application requests submitted by new shop owners.
  * **Approve:** Atomic transaction that creates the store owner's user account, registers the store listing linked to them, and updates request status.
  * **Reject:** Rejects listing application.

### 📱 4. Mobile Responsive Layouts
* Replaces wide tables with clean flexbox grid card layouts on screens under `768px`.
* Forms and detail overlays support scrollable viewports (`max-height: 90vh`) to prevent clipping.

---

## 📝 Form Validation Constraints

* **Name / Store Name:** Must be between 20 and 60 characters.
* **Address / Physical Location:** Maximum 400 characters.
* **Password:** 8-16 characters, must include at least one uppercase letter and one special character (e.g. `!`).
* **Email:** Must follow standard email format validations.

---

## ⚙️ Project Architecture & Setup

### Prerequisites
* **Node.js** (v18+ recommended)
* **PostgreSQL** database running locally

### 1. Backend Setup (`/backend`)
1. Open database config in `backend/src/config/database.ts` and set your Postgres credentials.
2. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
3. Seed the database with the initial administrator account:
   ```bash
   npm run seed
   ```
4. Start the backend server (runs on `http://localhost:5001`):
   ```bash
   npm run dev
   ```

### 2. Frontend Setup (`/frontend`)
1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server (runs on `http://localhost:5173`):
   ```bash
   npm run dev
   ```

---

## 🔑 Seed Test Credentials

For testing purposes, you can log in immediately using these pre-seeded credentials:

### System Administrator
* **Email:** `admin@storeratingapp.com`
* **Password:** `AdminPassword123!`

### Demo Normal User (Customer)
* **Email:** `normaluser@storeratingapp.com`
* **Password:** `UserPassword123!`

### Demo Store Owner (Owner)
* **Email:** `storeowner@storeratingapp.com`
* **Password:** `OwnerPassword123!`
