const mysql = require('mysql2/promise');

async function updateDatabase() {
  console.log('Connecting to XAMPP MySQL...');
  
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: 'printiq_db'
  });

  console.log('✓ Connected to MySQL');

  // Check if columns exist
  const [columns] = await connection.query(`
    SELECT COLUMN_NAME 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'printiq_db' 
    AND TABLE_NAME = 'users'
  `);

  const columnNames = columns.map(col => col.COLUMN_NAME);

  // Add name column if it doesn't exist
  if (!columnNames.includes('name')) {
    console.log('Adding name column...');
    await connection.query('ALTER TABLE users ADD COLUMN name VARCHAR(255) DEFAULT "" AFTER password');
    console.log('✓ Name column added');
  }

  // Add age column if it doesn't exist
  if (!columnNames.includes('age')) {
    console.log('Adding age column...');
    await connection.query('ALTER TABLE users ADD COLUMN age INT DEFAULT 0 AFTER name');
    console.log('✓ Age column added');
  }

  // Add contact column if it doesn't exist
  if (!columnNames.includes('contact')) {
    console.log('Adding contact column...');
    await connection.query('ALTER TABLE users ADD COLUMN contact VARCHAR(20) DEFAULT "" AFTER age');
    console.log('✓ Contact column added');
  }

  await connection.end();
  console.log('\n✓ Database update complete!');
  console.log('You can now use the sign-up feature in the app.');
}

updateDatabase().catch(err => {
  console.error('Update error:', err.message);
  process.exit(1);
});
