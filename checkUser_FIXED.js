// Check if user exists and create if needed
// Run with: node checkUser.js

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  info: (msg) => console.log(`${colors.cyan}ℹ${colors.reset} ${msg}`),
  warn: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
  title: (msg) => console.log(`\n${colors.blue}═══ ${msg} ═══${colors.reset}\n`)
};

async function checkAndCreateUser() {
  try {
    log.title('User Management Script');

    // Connect to database
    log.info('Connecting to MongoDB...');
    log.info(`Using MONGODB_URI: ${process.env.MONGODB_URI ? process.env.MONGODB_URI.substring(0, 30) + '...' : 'NOT FOUND'}`);
    
    await mongoose.connect(process.env.MONGODB_URI);
    log.success('Connected to MongoDB');

    // Import User model
    const User = require('./models/User');

    // Check if user exists
    const email = 'cashier@deliverpoint.com';
    log.info(`Checking if user exists: ${email}`);

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      log.success('User found in database!');
      console.log('\nUser Details:');
      console.log(`  Name: ${existingUser.name}`);
      console.log(`  Email: ${existingUser.email}`);
      console.log(`  Role: ${existingUser.role}`);
      console.log(`  Created: ${existingUser.createdAt}`);
      
      // Test password
      log.info('\nTesting password...');
      const isMatch = await bcrypt.compare('cashier123', existingUser.password);
      
      if (isMatch) {
        log.success('Password is correct! ✓');
        log.info('User credentials are valid. Login should work!');
      } else {
        log.error('Password does NOT match! ✗');
        log.warn('The password in database is different from "cashier123"');
        
        log.info('\nResetting password in 3 seconds... (Press Ctrl+C to cancel)');
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        log.info('Resetting password...');
        const salt = await bcrypt.genSalt(10);
        existingUser.password = await bcrypt.hash('cashier123', salt);
        await existingUser.save();
        
        log.success('Password reset successfully! ✓');
        log.success('You can now login with: cashier@deliverpoint.com / cashier123');
      }
    } else {
      log.warn('User NOT found in database');
      log.info('Creating new user...');

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('cashier123', salt);

      const newUser = await User.create({
        name: 'Cashier',
        email: 'cashier@deliverpoint.com',
        password: hashedPassword,
        role: 'cashier'
      });

      log.success('User created successfully! ✓');
      console.log('\nNew User Details:');
      console.log(`  Name: ${newUser.name}`);
      console.log(`  Email: ${newUser.email}`);
      console.log(`  Role: ${newUser.role}`);
      console.log(`  Password: cashier123`);
      
      log.success('\nYou can now login with these credentials!');
    }

    log.title('All Users in Database');
    const allUsers = await User.find().select('name email role createdAt');
    
    if (allUsers.length === 0) {
      log.warn('No users found in database');
    } else {
      console.table(allUsers.map(u => ({
        Name: u.name,
        Email: u.email,
        Role: u.role,
        Created: u.createdAt.toLocaleDateString()
      })));
    }

    await mongoose.connection.close();
    log.info('Database connection closed');
    log.success('\nDone! Now run: node testTransactions.js');

  } catch (error) {
    log.error(`Error: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
}

checkAndCreateUser();