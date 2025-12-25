const mongoose = require('mongoose');
const dotenv = require('dotenv');
const colors = require('colors');
const User = require('../models/User');
const Product = require('../models/Product');
const Customer = require('../models/Customer');

// Load env vars
dotenv.config();

// Connect to DB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected'.cyan.bold);
  } catch (error) {
    console.error(`Error: ${error.message}`.red.bold);
    process.exit(1);
  }
};

// Sample Users Data
const users = [
  {
    name: 'Admin User',
    email: 'admin@deliverpoint.com',
    password: 'admin123',
    role: 'admin',
    phone: '0123456789',
    isActive: true
  },
  {
    name: 'Manager User',
    email: 'manager@deliverpoint.com',
    password: 'manager123',
    role: 'manager',
    phone: '0123456788',
    isActive: true
  },
  {
    name: 'Cashier User',
    email: 'cashier@deliverpoint.com',
    password: 'cashier123',
    role: 'cashier',
    phone: '0123456787',
    isActive: true
  },
  {
    name: 'Thabo Molefe',
    email: 'thabo@deliverpoint.com',
    password: 'cashier123',
    role: 'cashier',
    phone: '0821234567',
    isActive: true
  }
];

// Sample Products Data with Cloudinary Images
const products = [
  // Beverages
  {
    name: 'Coca-Cola 330ml',
    description: 'Refreshing cola soft drink',
    barcode: '5449000000996',
    sku: 'BEV-001',
    category: 'Beverages',
    price: 12.95,
    cost: 8.50,
    stock: 150,
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    supplier: 'Coca-Cola South Africa',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/coca-cola-330ml.jpg'
  },
  {
    name: 'Coca-Cola 500ml',
    description: 'Refreshing cola soft drink',
    barcode: '5449000000989',
    sku: 'BEV-002',
    category: 'Beverages',
    price: 15.95,
    cost: 11.00,
    stock: 120,
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    supplier: 'Coca-Cola South Africa',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/coca-cola-500ml.jpg'
  },
  {
    name: 'Fanta Orange 330ml',
    description: 'Orange flavored soft drink',
    barcode: '5449000001016',
    sku: 'BEV-003',
    category: 'Beverages',
    price: 12.95,
    cost: 8.50,
    stock: 100,
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    supplier: 'Coca-Cola South Africa',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/fanta-orange.jpg'
  },
  {
    name: 'Sprite 330ml',
    description: 'Lemon-lime soft drink',
    barcode: '5449000002013',
    sku: 'BEV-004',
    category: 'Beverages',
    price: 12.95,
    cost: 8.50,
    stock: 100,
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    supplier: 'Coca-Cola South Africa',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/sprite.jpg'
  },
  {
    name: 'Mineral Water 500ml',
    description: 'Still mineral water',
    barcode: '6001087789012',
    sku: 'BEV-005',
    category: 'Beverages',
    price: 8.99,
    cost: 5.00,
    stock: 200,
    lowStockThreshold: 30,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/water-500ml.jpg'
  },
  {
    name: 'Mineral Water 1.5L',
    description: 'Still mineral water',
    barcode: '6001087789029',
    sku: 'BEV-006',
    category: 'Beverages',
    price: 14.99,
    cost: 9.00,
    stock: 150,
    lowStockThreshold: 25,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/water-1500ml.jpg'
  },
  
  // Dairy Products
  {
    name: 'Milk Full Cream 1L',
    description: 'Fresh full cream milk',
    barcode: '6001087345767',
    sku: 'DAI-001',
    category: 'Dairy',
    price: 17.95,
    cost: 12.00,
    stock: 80,
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15,
    unit: 'l',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/milk-full-cream.jpg'
  },
  {
    name: 'Milk Low Fat 1L',
    description: 'Fresh low fat milk',
    barcode: '6001087345774',
    sku: 'DAI-002',
    category: 'Dairy',
    price: 17.95,
    cost: 12.00,
    stock: 70,
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15,
    unit: 'l',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/milk-low-fat.jpg'
  },
  {
    name: 'Eggs Large 6 Pack',
    description: 'Farm fresh large eggs',
    barcode: '6001087456789',
    sku: 'DAI-003',
    category: 'Dairy',
    price: 24.99,
    cost: 18.00,
    stock: 45,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/eggs-6pack.jpg'
  },
  {
    name: 'Butter 500g',
    description: 'Salted butter',
    barcode: '6001087567890',
    sku: 'DAI-004',
    category: 'Dairy',
    price: 45.99,
    cost: 35.00,
    stock: 30,
    lowStockThreshold: 8,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/butter.jpg'
  },
  {
    name: 'Cheddar Cheese 400g',
    description: 'Mature cheddar cheese',
    barcode: '6001087567906',
    sku: 'DAI-005',
    category: 'Dairy',
    price: 52.99,
    cost: 40.00,
    stock: 25,
    lowStockThreshold: 8,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/cheddar-cheese.jpg'
  },
  {
    name: 'Plain Yogurt 1kg',
    description: 'Full cream plain yogurt',
    barcode: '6001087567913',
    sku: 'DAI-006',
    category: 'Dairy',
    price: 28.99,
    cost: 20.00,
    stock: 40,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'kg',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/yogurt.jpg'
  },
  
  // Bakery
  {
    name: 'Bread White Loaf',
    description: 'Freshly baked white bread',
    barcode: '6001087234521',
    sku: 'BAK-001',
    category: 'Bakery',
    price: 13.99,
    cost: 9.00,
    stock: 60,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/bread-white.jpg'
  },
  {
    name: 'Bread Brown Loaf',
    description: 'Freshly baked brown bread',
    barcode: '6001087234538',
    sku: 'BAK-002',
    category: 'Bakery',
    price: 14.99,
    cost: 10.00,
    stock: 55,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/bread-brown.jpg'
  },
  {
    name: 'Hot Dog Rolls 6 Pack',
    description: 'Soft hot dog rolls',
    barcode: '6001087234545',
    sku: 'BAK-003',
    category: 'Bakery',
    price: 16.99,
    cost: 11.00,
    stock: 40,
    lowStockThreshold: 8,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/hotdog-rolls.jpg'
  },
  
  // Snacks
  {
    name: 'Lays Chips 120g',
    description: 'Original flavor potato chips',
    barcode: '6001087678901',
    sku: 'SNK-001',
    category: 'Snacks',
    price: 19.99,
    cost: 12.00,
    stock: 100,
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/lays-chips.jpg'
  },
  {
    name: 'Simba Chips 125g',
    description: 'Original flavor potato chips',
    barcode: '6001087678918',
    sku: 'SNK-002',
    category: 'Snacks',
    price: 19.99,
    cost: 12.00,
    stock: 90,
    lowStockThreshold: 20,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/simba-chips.jpg'
  },
  {
    name: 'Peanuts Salted 200g',
    description: 'Roasted salted peanuts',
    barcode: '6001087678925',
    sku: 'SNK-003',
    category: 'Snacks',
    price: 22.99,
    cost: 15.00,
    stock: 70,
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/peanuts.jpg'
  },
  {
    name: 'Chocolate Bar 80g',
    description: 'Milk chocolate bar',
    barcode: '6001087678932',
    sku: 'SNK-004',
    category: 'Snacks',
    price: 15.99,
    cost: 10.00,
    stock: 85,
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15,
    unit: 'piece',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/chocolate-bar.jpg'
  },
  
  // Food
  {
    name: 'Sugar 1kg',
    description: 'White granulated sugar',
    barcode: '6001087901234',
    sku: 'FOO-001',
    category: 'Food',
    price: 18.99,
    cost: 13.00,
    stock: 70,
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15,
    unit: 'kg',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/sugar.jpg'
  },
  {
    name: 'Rice 2kg',
    description: 'Long grain white rice',
    barcode: '6001088012345',
    sku: 'FOO-002',
    category: 'Food',
    price: 42.99,
    cost: 32.00,
    stock: 55,
    lowStockThreshold: 12,
    taxable: true,
    taxRate: 15,
    unit: 'kg',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/rice.jpg'
  },
  {
    name: 'Cooking Oil 750ml',
    description: 'Sunflower cooking oil',
    barcode: '6001088012352',
    sku: 'FOO-003',
    category: 'Food',
    price: 28.99,
    cost: 22.00,
    stock: 60,
    lowStockThreshold: 12,
    taxable: true,
    taxRate: 15,
    unit: 'ml',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/cooking-oil.jpg'
  },
  {
    name: 'Salt 500g',
    description: 'Iodated table salt',
    barcode: '6001088012369',
    sku: 'FOO-004',
    category: 'Food',
    price: 8.99,
    cost: 5.00,
    stock: 80,
    lowStockThreshold: 15,
    taxable: true,
    taxRate: 15,
    unit: 'g',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/salt.jpg'
  },
  {
    name: 'Pasta 500g',
    description: 'Spaghetti pasta',
    barcode: '6001088012376',
    sku: 'FOO-005',
    category: 'Food',
    price: 16.99,
    cost: 11.00,
    stock: 65,
    lowStockThreshold: 12,
    taxable: true,
    taxRate: 15,
    unit: 'g',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/pasta.jpg'
  },
  
  // Household
  {
    name: 'Toilet Paper 9 Roll',
    description: 'Soft toilet tissue',
    barcode: '6001087890123',
    sku: 'HOU-001',
    category: 'Household',
    price: 34.99,
    cost: 25.00,
    stock: 50,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/toilet-paper.jpg'
  },
  {
    name: 'Dishwashing Liquid 750ml',
    description: 'Lemon scented',
    barcode: '6001087890130',
    sku: 'HOU-002',
    category: 'Household',
    price: 22.99,
    cost: 16.00,
    stock: 40,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'ml',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/dishwashing-liquid.jpg'
  },
  {
    name: 'Hand Soap 500ml',
    description: 'Antibacterial hand soap',
    barcode: '6001087890147',
    sku: 'HOU-003',
    category: 'Household',
    price: 18.99,
    cost: 13.00,
    stock: 45,
    lowStockThreshold: 10,
    taxable: true,
    taxRate: 15,
    unit: 'ml',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/hand-soap.jpg'
  },
  {
    name: 'Bin Bags 20L (15 Pack)',
    description: 'Strong refuse bags',
    barcode: '6001087890154',
    sku: 'HOU-004',
    category: 'Household',
    price: 24.99,
    cost: 18.00,
    stock: 35,
    lowStockThreshold: 8,
    taxable: true,
    taxRate: 15,
    unit: 'pack',
    imageUrl: 'https://res.cloudinary.com/dsls9rm5j/image/upload/v1734476400/deliver-point/bin-bags.jpg'
  }
];

// Sample Customers Data
const customers = [
  {
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '0821234567',
    address: {
      street: '123 Main Street',
      city: 'Johannesburg',
      state: 'Gauteng',
      zipCode: '2001',
      country: 'South Africa'
    },
    loyaltyPoints: 150,
    totalSpent: 1500.00,
    totalTransactions: 12,
    tier: 'bronze',
    isActive: true
  },
  {
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    phone: '0827654321',
    address: {
      street: '456 Oak Avenue',
      city: 'Pretoria',
      state: 'Gauteng',
      zipCode: '0002',
      country: 'South Africa'
    },
    loyaltyPoints: 85,
    totalSpent: 850.00,
    totalTransactions: 8,
    tier: 'bronze',
    isActive: true
  },
  {
    name: 'Thabo Mofokeng',
    email: 'thabo.m@example.com',
    phone: '0831234567',
    address: {
      street: '789 Park Road',
      city: 'Sandton',
      state: 'Gauteng',
      zipCode: '2196',
      country: 'South Africa'
    },
    loyaltyPoints: 520,
    totalSpent: 5200.00,
    totalTransactions: 42,
    tier: 'gold',
    isActive: true
  },
  {
    name: 'Lerato Ndlovu',
    email: 'lerato@example.com',
    phone: '0849876543',
    address: {
      street: '321 Rose Street',
      city: 'Midrand',
      state: 'Gauteng',
      zipCode: '1685',
      country: 'South Africa'
    },
    loyaltyPoints: 230,
    totalSpent: 2300.00,
    totalTransactions: 18,
    tier: 'silver',
    isActive: true
  },
  {
    name: 'Michael Johnson',
    email: 'michael.j@example.com',
    phone: '0765432109',
    address: {
      street: '555 High Street',
      city: 'Centurion',
      state: 'Gauteng',
      zipCode: '0046',
      country: 'South Africa'
    },
    loyaltyPoints: 1250,
    totalSpent: 12500.00,
    totalTransactions: 95,
    tier: 'platinum',
    isActive: true
  }
];

// Seed Database
const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('\n🗑️  Clearing existing data...'.yellow.bold);
    
    // Clear existing data
    await User.deleteMany();
    await Product.deleteMany();
    await Customer.deleteMany();
    
    console.log('✓ Data cleared'.green);

    console.log('\n📦 Seeding database...'.yellow.bold);

    // Insert Users - Use User.create() to trigger password hashing
    console.log('\n👥 Creating users...'.cyan);
    const createdUsers = await Promise.all(
      users.map(userData => User.create(userData))
    );
    console.log(`✓ ${createdUsers.length} users created`.green);
    createdUsers.forEach(user => {
      console.log(`   - ${user.name} (${user.role}): ${user.email}`.gray);
    });

    // Insert Products
    console.log('\n📦 Creating products...'.cyan);
    const createdProducts = await Product.insertMany(products);
    console.log(`✓ ${createdProducts.length} products created`.green);
    
    // Group products by category
    const productsByCategory = createdProducts.reduce((acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1;
      return acc;
    }, {});
    
    Object.entries(productsByCategory).forEach(([category, count]) => {
      console.log(`   - ${category}: ${count} products`.gray);
    });

    // Insert Customers
    console.log('\n👥 Creating customers...'.cyan);
    const createdCustomers = await Customer.insertMany(customers);
    console.log(`✓ ${createdCustomers.length} customers created`.green);
    createdCustomers.forEach(customer => {
      console.log(`   - ${customer.name} (${customer.tier}): ${customer.phone}`.gray);
    });

    // Summary
    console.log('\n' + '='.repeat(50).cyan);
    console.log('🎉 DATABASE SEEDED SUCCESSFULLY!'.green.bold);
    console.log('='.repeat(50).cyan);
    
    console.log('\n📊 Summary:'.yellow.bold);
    console.log(`   Users:     ${createdUsers.length}`.white);
    console.log(`   Products:  ${createdProducts.length}`.white);
    console.log(`   Customers: ${createdCustomers.length}`.white);
    
    console.log('\n🔐 Login Credentials:'.yellow.bold);
    console.log('   Admin:    admin@deliverpoint.com / admin123'.cyan);
    console.log('   Manager:  manager@deliverpoint.com / manager123'.cyan);
    console.log('   Cashier:  cashier@deliverpoint.com / cashier123'.cyan);
    
    console.log('\n📸 Product Images:'.yellow.bold);
    console.log('   All products have placeholder Cloudinary URLs'.white);
    console.log('   Upload your images and update URLs in MongoDB'.white);
    
    console.log('\n🚀 Next Steps:'.yellow.bold);
    console.log('   1. Start the server: npm run dev'.white);
    console.log('   2. Test the API: http://localhost:5000/health'.white);
    console.log('   3. Login with credentials above'.white);
    console.log('   4. Start the frontend: npm start'.white);
    console.log('   5. Upload product images to Cloudinary'.white);
    
    console.log('\n');
    
    process.exit(0);
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}`.red.bold);
    process.exit(1);
  }
};

// Run seeder
seedDatabase();