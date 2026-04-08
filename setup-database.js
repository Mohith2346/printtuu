const mysql = require('mysql2/promise');

async function setupDatabase() {
  console.log('Connecting to XAMPP MySQL...');
  
  // Connect without specifying database
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: ''
  });

  console.log('✓ Connected to MySQL');

  // Create database
  console.log('Creating database printiq_db...');
  await connection.query('CREATE DATABASE IF NOT EXISTS printiq_db');
  console.log('✓ Database created');

  // Switch to the new database
  await connection.query('USE printiq_db');

  // Create users table
  console.log('Creating users table...');
  await connection.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(255),
      age INT,
      contact VARCHAR(20),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('✓ Users table created');

  // Create print_jobs table
  console.log('Creating print_jobs table...');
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
  console.log('✓ Print jobs table created');

  await connection.end();
  console.log('\n✓ Database setup complete!');
  console.log('You can now run: node create-test-user.js');
}

setupDatabase().catch(err => {
  console.error('Setup error:', err.message);
  process.exit(1);
});
