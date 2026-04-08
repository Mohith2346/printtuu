# MySQL Setup Guide for PrintIQ

## Prerequisites
1. Install MySQL Server on your machine
2. Start MySQL service

## Configuration Steps

### 1. Update Database Credentials
Edit `db-config.js` and update the following:

```javascript
const dbConfig = {
  host: 'localhost',      // Your MySQL host
  user: 'root',           // Your MySQL username
  password: 'your_password',  // Your MySQL password
  database: 'printiq_db', // Database name
  // ... rest of config
};
```

### 2. Create Database
Open MySQL command line or MySQL Workbench and run:

```sql
CREATE DATABASE printiq_db;
```

### 3. Tables Auto-Creation
The app will automatically create the required tables when it starts:
- `users` - Stores user accounts
- `print_jobs` - Stores print job history

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Print Jobs Table
```sql
CREATE TABLE print_jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  copies INT DEFAULT 1,
  color_mode VARCHAR(50) DEFAULT 'Full Color',
  paper_size VARCHAR(50) DEFAULT 'A4 Standard',
  sides VARCHAR(50) DEFAULT 'Single Sided',
  amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'completed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

## Creating Test User

You can create a test user by running this SQL:

```sql
-- Note: Password will be hashed by the app, so use the registration feature
-- Or manually insert with bcrypt hash
```

Or use the app's registration feature (you'll need to add a registration UI).

## Testing the Connection

1. Make sure MySQL is running
2. Update credentials in `db-config.js`
3. Run the app: `npm start`
4. Check console for "✓ Database tables initialized successfully"

## Troubleshooting

### Connection Error
- Verify MySQL is running: `mysql -u root -p`
- Check credentials in `db-config.js`
- Ensure database exists: `SHOW DATABASES;`

### Authentication Error
- Check if user exists in database
- Verify password is correct

### Table Creation Error
- Check MySQL user has CREATE TABLE permissions
- Manually create database if needed
