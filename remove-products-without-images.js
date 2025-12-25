// remove-products-without-images.js
// Delete all products that don't have images

require('dotenv').config();
const mongoose = require('mongoose');

// Product Schema
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sku: String,
  barcode: String,
  category: String,
  price: { type: Number, required: true },
  cost: Number,
  stock: { type: Number, default: 0 },
  minStock: { type: Number, default: 5 },
  description: String,
  imageUrl: String,
  taxable: { type: Boolean, default: true },
  taxRate: { type: Number, default: 15 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);

async function removeProductsWithoutImages() {
  console.log('🗑️  REMOVING PRODUCTS WITHOUT IMAGES\n');
  console.log('═══════════════════════════════════════\n');

  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pos-system', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected\n');

    // Find all products
    console.log('Analyzing products...\n');
    const allProducts = await Product.find({});
    
    // Separate products with and without images
    const productsWithImages = [];
    const productsWithoutImages = [];

    allProducts.forEach(product => {
      if (!product.imageUrl || product.imageUrl.trim() === '') {
        productsWithoutImages.push(product);
      } else {
        productsWithImages.push(product);
      }
    });

    console.log('📊 Current Status:');
    console.log(`   • Total products: ${allProducts.length}`);
    console.log(`   • Products WITH images: ${productsWithImages.length}`);
    console.log(`   • Products WITHOUT images: ${productsWithoutImages.length}\n`);

    if (productsWithoutImages.length === 0) {
      console.log('✅ All products already have images! Nothing to remove.\n');
      return;
    }

    // Show products to be deleted
    console.log('🗑️  Products to be deleted:\n');
    productsWithoutImages.forEach((product, index) => {
      console.log(`   ${index + 1}. ${product.name} (${product.category || 'no category'})`);
    });

    console.log('\n═══════════════════════════════════════');
    console.log('⚠️  WARNING: This will permanently delete these products!');
    console.log('═══════════════════════════════════════\n');

    // Delete products without images
    console.log('Deleting products without images...\n');
    
    const deleteResult = await Product.deleteMany({
      $or: [
        { imageUrl: { $exists: false } },
        { imageUrl: null },
        { imageUrl: '' }
      ]
    });

    console.log('═══════════════════════════════════════');
    console.log('✅ CLEANUP COMPLETE!\n');
    console.log('📊 Summary:');
    console.log(`   • Products deleted: ${deleteResult.deletedCount}`);
    console.log(`   • Products remaining: ${productsWithImages.length}`);
    console.log('═══════════════════════════════════════\n');

    // Show remaining products by category
    console.log('📦 Remaining products by category:\n');
    const categoryCounts = {};
    productsWithImages.forEach(product => {
      const cat = product.category || 'uncategorized';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    Object.entries(categoryCounts).forEach(([category, count]) => {
      const icon = {
        beverages: '🍹',
        dairy: '🥛',
        produce: '🥕',
        bakery: '🍞',
        meat: '🥩',
        snacks: '🍿'
      }[category] || '📦';
      
      console.log(`   ${icon} ${category}: ${count} products`);
    });

    console.log('\n✅ Your POS now only shows products with images!\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB\n');
  }
}

// Run
removeProductsWithoutImages().catch(error => {
  console.error('❌ Fatal Error:', error);
  process.exit(1);
});