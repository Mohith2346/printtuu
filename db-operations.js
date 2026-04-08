const { pool } = require('./db-config');
const bcrypt = require('bcrypt');

// User Operations
async function createUser(email, password, name, age, contact) {
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (email, password, name, age, contact) VALUES (?, ?, ?, ?, ?)',
      [email, hashedPassword, name, age, contact]
    );
    return { success: true, userId: result.insertId };
  } catch (error) {
    console.error('Create user error:', error);
    return { success: false, error: error.message };
  }
}

async function authenticateUser(email, password) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    if (rows.length === 0) {
      return { success: false, error: 'User not found' };
    }
    
    const user = rows[0];
    const isValid = await bcrypt.compare(password, user.password);
    
    if (isValid) {
      return { success: true, user: { id: user.id, email: user.email } };
    } else {
      return { success: false, error: 'Invalid password' };
    }
  } catch (error) {
    console.error('Authentication error:', error);
    return { success: false, error: error.message };
  }
}

// Print Job Operations
async function createPrintJob(userId, jobData) {
  try {
    const [result] = await pool.query(
      `INSERT INTO print_jobs (user_id, file_name, copies, color_mode, paper_size, sides, amount, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        jobData.fileName,
        jobData.copies || 1,
        jobData.colorMode || 'Full Color',
        jobData.paperSize || 'A4 Standard',
        jobData.sides || 'Single Sided',
        jobData.amount,
        jobData.status || 'completed'
      ]
    );
    return { success: true, jobId: result.insertId };
  } catch (error) {
    console.error('Create print job error:', error);
    return { success: false, error: error.message };
  }
}

async function getUserJobs(userId) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM print_jobs WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return { success: true, jobs: rows };
  } catch (error) {
    console.error('Get user jobs error:', error);
    return { success: false, error: error.message };
  }
}

async function getJobById(jobId) {
  try {
    const [rows] = await pool.query('SELECT * FROM print_jobs WHERE id = ?', [jobId]);
    return { success: true, job: rows[0] || null };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function updateJobStatus(jobId, status) {
  try {
    await pool.query('UPDATE print_jobs SET status = ? WHERE id = ?', [status, jobId]);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  createUser,
  authenticateUser,
  createPrintJob,
  getUserJobs,
  getJobById,
  updateJobStatus
};;

