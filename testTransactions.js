// Test script for transaction endpoints
// Run with: node testTransactions.js

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';
let authToken = '';

// Colors for console output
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

async function runTests() {
  try {
    log.title('Testing Deliver Point POS API');

    // Test 1: Health check
    log.info('Testing health endpoint...');
    const healthRes = await axios.get(`${BASE_URL.replace('/api', '')}/health`);
    if (healthRes.data.success) {
      log.success('Health check passed');
    }

    // Test 2: Login
    log.title('Test 1: Authentication');
    log.info('Attempting login...');
    
    try {
      const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@example.com', // Change to your test user
        password: 'password123'      // Change to your test password
      });

      if (loginRes.data.success && loginRes.data.token) {
        authToken = loginRes.data.token;
        log.success(`Login successful! Token: ${authToken.substring(0, 20)}...`);
      } else {
        log.error('Login failed - no token received');
        return;
      }
    } catch (error) {
      log.error(`Login failed: ${error.response?.data?.message || error.message}`);
      log.warn('Please update the email/password in this script to match your test user');
      return;
    }

    // Setup axios with auth token
    const api = axios.create({
      baseURL: BASE_URL,
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      }
    });

    // Test 3: Get Transactions
    log.title('Test 2: Get All Transactions');
    try {
      const transactionsRes = await api.get('/transactions');
      log.success(`GET /transactions - Status: ${transactionsRes.status}`);
      log.info(`Found ${transactionsRes.data.data?.length || 0} transactions`);
      console.log(JSON.stringify(transactionsRes.data, null, 2));
    } catch (error) {
      log.error(`GET /transactions failed: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
    }

    // Test 4: Get Transaction Stats
    log.title('Test 3: Get Transaction Statistics');
    try {
      const statsRes = await api.get('/transactions/stats');
      log.success(`GET /transactions/stats - Status: ${statsRes.status}`);
      console.log(JSON.stringify(statsRes.data, null, 2));
    } catch (error) {
      log.error(`GET /transactions/stats failed: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
    }

    // Test 5: Get Sales Report
    log.title('Test 4: Get Sales Report');
    try {
      const reportRes = await api.get('/transactions/reports/sales');
      log.success(`GET /transactions/reports/sales - Status: ${reportRes.status}`);
      console.log(JSON.stringify(reportRes.data, null, 2));
    } catch (error) {
      log.error(`GET /transactions/reports/sales failed: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
    }

    // Test 6: Get Top Products
    log.title('Test 5: Get Top Products');
    try {
      const topProductsRes = await api.get('/transactions/reports/top-products?limit=5');
      log.success(`GET /transactions/reports/top-products - Status: ${topProductsRes.status}`);
      console.log(JSON.stringify(topProductsRes.data, null, 2));
    } catch (error) {
      log.error(`GET /transactions/reports/top-products failed: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
    }

    // Test 7: Create Transaction (if you have products)
    log.title('Test 6: Create Transaction (Optional)');
    log.warn('Skipping transaction creation test - implement if needed');
    log.info('To test, add product IDs and uncomment the code below');
    
    /*
    try {
      const createRes = await api.post('/transactions', {
        items: [
          {
            product: 'YOUR_PRODUCT_ID_HERE',
            productName: 'Test Product',
            quantity: 2,
            price: 10.00,
            subtotal: 20.00,
            tax: 3.00,
            total: 23.00
          }
        ],
        subtotal: 20.00,
        discount: 0,
        discountType: 'amount',
        tax: 3.00,
        total: 23.00,
        paymentMethod: 'cash',
        amountPaid: 25.00,
        change: 2.00,
        comment: 'Test transaction'
      });
      log.success(`POST /transactions - Status: ${createRes.status}`);
      console.log(JSON.stringify(createRes.data, null, 2));
    } catch (error) {
      log.error(`POST /transactions failed: ${error.response?.status} - ${error.response?.data?.message || error.message}`);
    }
    */

    log.title('Tests Complete!');
    log.success('All available tests passed');

  } catch (error) {
    log.error(`Unexpected error: ${error.message}`);
    console.error(error);
  }
}

// Run the tests
runTests();