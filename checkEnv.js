// Check environment variables
require('dotenv').config();

console.log('\n=== Environment Variables ===\n');

const envVars = [
  'MONGO_URI',
  'MONGODB_URI', 
  'DATABASE_URL',
  'DB_URI',
  'JWT_SECRET',
  'PORT',
  'NODE_ENV'
];

envVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    // Hide sensitive data
    const display = varName.includes('SECRET') || varName.includes('URI') || varName.includes('URL')
      ? value.substring(0, 20) + '...' 
      : value;
    console.log(`✓ ${varName}: ${display}`);
  } else {
    console.log(`✗ ${varName}: NOT SET`);
  }
});

console.log('\n=== All Environment Variables ===\n');
Object.keys(process.env)
  .filter(key => !key.startsWith('npm_') && !key.startsWith('PATH'))
  .forEach(key => {
    const value = process.env[key];
    const display = key.includes('SECRET') || key.includes('URI') || key.includes('URL') || key.includes('PASSWORD')
      ? value?.substring(0, 20) + '...' 
      : value;
    console.log(`${key}: ${display}`);
  });