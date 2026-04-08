const { createUser } = require('./db-operations');
const { initializeDatabase } = require('./db-config');

async function createTestUser() {
  console.log('Initializing database...');
  await initializeDatabase();
  
  console.log('Creating test user...');
  const result = await createUser('test@printiq.com', 'password123');
  
  if (result.success) {
    console.log('✓ Test user created successfully!');
    console.log('Email: test@printiq.com');
    console.log('Password: password123');
    console.log('User ID:', result.userId);
  } else {
    console.error('✗ Failed to create user:', result.error);
  }
  
  process.exit(0);
}

createTestUser();
