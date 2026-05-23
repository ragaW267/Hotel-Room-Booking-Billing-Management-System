# Hotel Room Booking and Billing Management System

A full-stack hotel management web application built using React, Node.js, Express, and MySQL.

This project allows management of hotel rooms, guests, bookings, billing, and payments with real-time backend database interaction.

---

## Features

- Guest management (individual and group bookings)
- Room management with status tracking
- Booking creation and management
- Automatic room status updates
- Billing and invoice generation
- Payment tracking
- Search and filtering
- Real-time SQL query logging
- Interactive dashboard

---

## Tech Stack

### Frontend
- React
- Vite
- Axios
- Recharts

### Backend
- Node.js
- Express.js
- MySQL2

### Database
- MySQL

---

# Prerequisites

Install the following software before running the project.

## 1. Node.js

Download:
https://nodejs.org/

Recommended:
**LTS version**

Verify installation:

```bash
node -v
npm -v
```

---

## 2. MySQL Server

Download:
https://dev.mysql.com/downloads/mysql/

Install:
- MySQL Server 8.x
- MySQL Workbench

During installation:
- Choose **Developer Default**
- Set a root password
- Keep port as:
```text
3306
```

Verify installation:
Open MySQL Workbench and connect to localhost.

---

# Project Setup

## Step 1: Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd Hotel-Room-Booking-Billing-Management-System
```

---

## Step 2: Install Frontend Dependencies

```bash
npm install
```

---

## Step 3: Install Backend Dependencies

```bash
cd backend
npm install
```

---

# Database Setup

## Step 4: Create Database

Open MySQL Workbench.

Run:

```sql
CREATE DATABASE hotel_management;
USE hotel_management;
```

---

## Step 5: Create Tables

Run the following SQL:

```sql
CREATE TABLE guest (
  guest_id VARCHAR(10) PRIMARY KEY,
  phone VARCHAR(15),
  email VARCHAR(50)
);

CREATE TABLE individual (
  guest_id VARCHAR(10) PRIMARY KEY,
  name VARCHAR(50),
  id_proof VARCHAR(30),
  FOREIGN KEY (guest_id) REFERENCES guest(guest_id)
);

CREATE TABLE group_booking (
  guest_id VARCHAR(10) PRIMARY KEY,
  booking_name VARCHAR(50),
  booking_person_id VARCHAR(30),
  no_of_people INT,
  FOREIGN KEY (guest_id) REFERENCES guest(guest_id)
);

CREATE TABLE room (
  room_id VARCHAR(10) PRIMARY KEY,
  room_no INT,
  room_type VARCHAR(20),
  status VARCHAR(20),
  price_per_day INT
);

CREATE TABLE staff (
  staff_id VARCHAR(10) PRIMARY KEY,
  staff_name VARCHAR(50),
  role VARCHAR(30)
);

CREATE TABLE booking (
  booking_id VARCHAR(10) PRIMARY KEY,
  guest_id VARCHAR(10),
  room_id VARCHAR(10),
  staff_id VARCHAR(10),
  check_in_date DATE,
  check_out_date DATE,
  FOREIGN KEY (guest_id) REFERENCES guest(guest_id),
  FOREIGN KEY (room_id) REFERENCES room(room_id),
  FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
);

CREATE TABLE invoice (
  invoice_no VARCHAR(10),
  booking_id VARCHAR(10),
  total_amount INT,
  tax INT,
  PRIMARY KEY (invoice_no, booking_id),
  FOREIGN KEY (booking_id) REFERENCES booking(booking_id)
);

CREATE TABLE payment (
  payment_id VARCHAR(10) PRIMARY KEY,
  guest_id VARCHAR(10),
  invoice_no VARCHAR(10),
  booking_id VARCHAR(10),
  payment_date DATE,
  amount INT,
  FOREIGN KEY (guest_id) REFERENCES guest(guest_id),
  FOREIGN KEY (invoice_no, booking_id) REFERENCES invoice(invoice_no, booking_id)
);
```

---

## Step 6: Configure Database Connection

Open:

```text
backend/db.js
```

Update:

```js
host: 'localhost',
user: 'root',
password: 'YOUR_MYSQL_PASSWORD',
database: 'hotel_management'
```

---

# Running the Project

## Start Backend

Open terminal:

```bash
cd backend
node server.js
```

Expected output:

```text
MySQL Connected
Server running on port 5000
```

---

## Start Frontend

Open another terminal:

```bash
npm run dev
```

Expected output:

```text
Local: http://localhost:5173
```

Open browser:

```text
http://localhost:5173
```

---

# Project Flow

Frontend (React)
↓
Backend API (Node.js / Express)
↓
MySQL Database

---

# Notes

- MySQL server must be running
- Backend must start before frontend
- SQL queries are logged in backend console
- Ensure correct MySQL password in db.js

---

# License

MIT License