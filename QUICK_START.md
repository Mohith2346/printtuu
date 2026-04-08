# Quick Start - MySQL Integration with XAMPP

## What Changed
✓ Removed Firebase dependencies
✓ Added MySQL database with mysql2 package
✓ Added bcrypt for secure password hashing
✓ Created database configuration and operations modules
✓ Updated Electron IPC for secure database communication
✓ Configured for XAMPP MySQL server

## Files Created/Modified

### New Files:
- `db-config.js` - MySQL connection (configured for XAMPP)
- `db-operations.js` - Database CRUD operations
- `preload.js` - Secure IPC bridge
- `renderer.js` - Frontend MySQL integration
- `create-test-user.js` - Helper script to create test users
- `MYSQL_SETUP.md` - Detailed setup instructions

### Modified Files:
- `main.js` - Added IPC handlers and database initialization
- `index.html` - Replaced Firebase scripts with renderer.js

## Setup Steps with XAMPP

1. **Start XAMPP**
   - Open XAMPP Control Panel
   - Start "Apache" (optional, for phpMyAdmin)
   - Start "MySQL" (required)
   - Wait until MySQL shows "Running" status

2. **Create Database**
   
   Option A - Using phpMyAdmin (Easy):
   - Open browser: http://localhost/phpmyadmin
   - Click "New" in left sidebar
   - Database name: `printiq_db`
   - Click "Create"

   Option B - Using MySQL Command Line:
   ```sql
   CREATE DATABASE printiq_db;
   ```

3. **Database Configuration** (Already Done!)
   The `db-config.js` is already configured for XAMPP defaults:
   - Host: localhost
   - Port: 3306
   - User: root
   - Password: (empty)
   - Database: printiq_db

4. **Create Test User**
   ```bash
   node create-test-user.js
   ```
   This creates: test@printiq.com / password123

5. **Run the App**
   ```bash
   npm start
   ```

## Login Credentials
- Email: test@printiq.com
- Password: password123

## XAMPP Troubleshooting

### MySQL won't start in XAMPP
- Port 3306 might be in use
- Check if another MySQL service is running
- In XAMPP, click "Config" → "my.ini" and verify port

### Connection Error
- Ensure MySQL is running (green in XAMPP)
- Check phpMyAdmin works: http://localhost/phpmyadmin
- Verify database `printiq_db` exists

### Port Already in Use
If port 3306 is taken, change it in XAMPP:
1. Stop MySQL in XAMPP
2. Click Config → my.ini
3. Change port (e.g., to 3307)
4. Update `db-config.js` port to match
5. Restart MySQL

## Database Tables

### users
- id, email, password (hashed), created_at

### print_jobs
- id, user_id, file_name, copies, color_mode, paper_size, sides, amount, status, created_at

## Viewing Data in phpMyAdmin
1. Go to http://localhost/phpmyadmin
2. Click "printiq_db" database
3. View tables: users, print_jobs
4. Browse data after creating print jobs
