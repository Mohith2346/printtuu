const mysql = require('mysql2/promise');

// MySQL Database Configuration for XAMPP
const dbConfig = {
  host: 'localhost',
  port: 3306,              // XAMPP default MySQL port
  user: 'root',            // XAMPP default user
  password: '',            // XAMPP default: empty password
  database: 'printiq_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Initialize database tables
async function initializeDatabase() {
  try {
    const connection = await pool.getConnection();
    
    // Create users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        age INT NOT NULL,
        contact VARCHAR(20) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create print_jobs table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS print_jobs (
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
      )
    `);
    
    console.log('✓ Database tables initialized successfully');
    connection.release();
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

module.exports = { pool, initializeDatabase };
