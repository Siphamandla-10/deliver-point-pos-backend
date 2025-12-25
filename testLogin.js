const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env
dotenv.config();

async function testUser() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    const User = require('./models/User');
    
    // IMPORTANT: Include password field with +password
    const user = await User.findOne({ email: 'cashier@deliverpoint.com' }).select('+password');
    
    if (user) {
      console.log('\n✅ User found!');
      console.log('Email:', user.email);
      console.log('Name:', user.name);
      console.log('Role:', user.role);
      console.log('Active:', user.isActive);
      console.log('Has password?', user.password ? '✅ YES' : '❌ NO');
      
      if (user.password) {
        // Test password
        const isMatch = await user.matchPassword('cashier123');
        console.log('\nPassword "cashier123" match:', isMatch ? '✅ YES' : '❌ NO');
      } else {
        console.log('\n❌ Password is missing! Need to re-seed database.');
      }
    } else {
      console.log('\n❌ User NOT found!');
      console.log('Run: npm run seed');
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testUser();