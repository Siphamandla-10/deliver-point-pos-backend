// simple-create-products.js
// Simple script to create products with uploaded images

const fs = require('fs');

const API_HOST = 'localhost';
const API_PORT = 5000;
const ADMIN_EMAIL = 'cashier@deliverpoint.com';
const ADMIN_PASSWORD = 'cashier123';

// Load uploaded images
let uploadedImages = [];
try {
  const data = fs.readFileSync('./uploaded-images.json', 'utf8');
  uploadedImages = JSON.parse(data);
  console.log(`✅ Loaded ${uploadedImages.length} uploaded images\n`);
} catch (error) {
  console.error('❌ Error loading uploaded-images.json');
  console.error('   Make sure you ran bulk-upload-images-v2.js first!');
  process.exit(1);
}

// Create image URL map
const imageMap = {};
uploadedImages.forEach(img => {
  imageMap[img.filename.toLowerCase()] = img.url;
});

// Product data
const productsData = [
  {
    imageFilename: 'coca-cola',
    name: 'Coca Cola 500ml',
    sku: 'COC500',
    barcode: '1234567890001',
    category: 'Beverages',
    price: 15.99,
    cost: 10.00,
    stock: 100,
    description: 'Refreshing cola drink',
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15
  },
  {
    imageFilename: 'water-bottle',
    name: 'Spring Water 500ml',
    sku: 'WTR500',
    barcode: '1234567890002',
    category: 'Beverages',
    price: 8.99,
    cost: 5.00,
    stock: 200,
    description: 'Pure spring water',
    lowStockThreshold: 30,
    taxable: true,
    taxRate: 15
  },
  {
    imageFilename: 'milk-2l',
    name: 'Fresh Milk 2L',
    sku: 'MLK2L',
    barcode: '1234567890003',
    category: 'Dairy',
    price: 32.99,
    cost: 25.00,
    stock: 50,
    description: 'Fresh full cream milk',
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15
  },
  {
    imageFilename: 'white-bread',
    name: 'Fresh White Bread',
    sku: 'BRD700',
    barcode: '1234567890004',
    category: 'Bakery',
    price: 22.99,
    cost: 15.00,
    stock: 75,
    description: 'Fresh baked white bread',
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15
  },
  {
    imageFilename: 'lays-chips',
    name: 'Lays Original Chips 100g',
    sku: 'LAY100',
    barcode: '1234567890005',
    category: 'Snacks',
    price: 18.99,
    cost: 12.00,
    stock: 150,
    description: 'Crispy potato chips',
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15
  }
];

// HTTP request helper
function makeRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_HOST,
      port: API_PORT,
      path: path,  // Full path including /api
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = require('http').request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(response);
          } else {
            reject(new Error(response.message || `HTTP ${res.statusCode}: ${body}`));
          }
        } catch (error) {
          reject(new Error(`Failed to parse response: ${body}`));
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Main function
async function createProducts() {
  console.log('🚀 Creating products with images...\n');

  try {
    // Login
    console.log('🔐 Logging in...');
    const loginResponse = await makeRequest('POST', '/api/auth/login', {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    });

    if (!loginResponse.success || !loginResponse.data?.token) {
      throw new Error('Login failed - no token received');
    }

    const token = loginResponse.data.token;
    console.log('✅ Logged in successfully\n');

    // Create products
    let created = 0;
    for (const productData of productsData) {
      const imageUrl = imageMap[productData.imageFilename.toLowerCase()];
      
      if (!imageUrl) {
        console.log(`⚠️  No image found for: ${productData.imageFilename}`);
        console.log(`   Skipping ${productData.name}...\n`);
        continue;
      }

      try {
        const product = {
          ...productData,
          imageUrl
        };
        delete product.imageFilename;

        await makeRequest('POST', '/api/products', product, token);
        console.log(`✅ Created: ${productData.name}`);
        created++;

        // Small delay
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (error) {
        console.error(`❌ Failed to create ${productData.name}:`, error.message);
      }
    }

    console.log('\n═══════════════════════════════════════');
    console.log(`✅ Products created: ${created}/${productsData.length}`);
    console.log('═══════════════════════════════════════\n');

    console.log('📋 Created Products with Images:');
    productsData.slice(0, created).forEach((p, i) => {
      console.log(`   ${i + 1}. ${p.name} (${p.sku})`);
    });

    console.log('\n💡 Next steps:');
    console.log('   1. Test API: curl http://localhost:5000/api/products');
    console.log('   2. Open your POS app');
    console.log('   3. Search for products');
    console.log('   4. See products with images! 🎉\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nTroubleshooting:');
    console.error('   1. Make sure backend server is running (npm start)');
    console.error('   2. Check server is on port 5000');
    console.error('   3. Make sure admin user exists (email: admin@pos.com)');
    console.error('   4. Check uploaded-images.json exists');
    
    if (error.message.includes('ECONNREFUSED')) {
      console.error('\n   ⚠️  Server not running! Start it with: npm start');
    }
    
    console.log('');
    process.exit(1);
  }
}

// Run
createProducts();