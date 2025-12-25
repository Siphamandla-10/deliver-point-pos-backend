// upload-existing-beverages.js
// Upload your existing beverage images and create products

require('dotenv').config();
const cloudinary = require('cloudinary').v2;
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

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

const IMAGES_FOLDER = './product-images/beverages';

// Default price based on product type
function getDefaultPrice(productName) {
  const name = productName.toLowerCase();
  
  if (name.includes('energy') || name.includes('red bull') || name.includes('monster')) {
    return 35.00;
  }
  if (name.includes('juice')) {
    return 25.00;
  }
  if (name.includes('water')) {
    return 10.00;
  }
  if (name.includes('tea') || name.includes('coffee')) {
    return 20.00;
  }
  
  // Default for sodas
  return 15.00;
}

// Convert filename to product name
function formatProductName(filename) {
  // Remove extension
  let name = filename.replace(/\.(jpg|jpeg|png|webp)$/i, '');
  
  // Replace hyphens and underscores with spaces
  name = name.replace(/[-_]/g, ' ');
  
  // Capitalize each word
  name = name.split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return name;
}

// Get all image files from beverages folder
function getImageFiles() {
  if (!fs.existsSync(IMAGES_FOLDER)) {
    console.error(`❌ Folder not found: ${IMAGES_FOLDER}`);
    console.log('\nPlease make sure the product-images/beverages folder exists with your images');
    return [];
  }

  const files = fs.readdirSync(IMAGES_FOLDER);
  const imageFiles = [];

  files.forEach(file => {
    const filePath = path.join(IMAGES_FOLDER, file);
    const stat = fs.statSync(filePath);

    if (stat.isFile()) {
      const ext = path.extname(file).toLowerCase();
      if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
        imageFiles.push({
          path: filePath,
          filename: file,
          name: formatProductName(file)
        });
      }
    }
  });

  return imageFiles;
}

// Upload image to Cloudinary
async function uploadImage(imagePath, productName) {
  try {
    const result = await cloudinary.uploader.upload(imagePath, {
      folder: 'pos-products/beverages',
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' }
      ]
    });

    console.log(`   ✅ Uploaded: ${productName}`);
    return result.secure_url;
  } catch (error) {
    console.error(`   ❌ Failed: ${productName} - ${error.message}`);
    return null;
  }
}

// Main function
async function uploadAndCreateBeverages() {
  console.log('🍹 UPLOADING EXISTING BEVERAGES\n');
  console.log('═══════════════════════════════════════\n');

  // Get all images from beverages folder
  const imageFiles = getImageFiles();

  if (imageFiles.length === 0) {
    console.log('❌ No images found in product-images/beverages folder\n');
    console.log('Please add your beverage images to the product-images/beverages folder');
    console.log('Supported formats: JPG, JPEG, PNG, WEBP\n');
    return;
  }

  console.log(`📸 Found ${imageFiles.length} beverage images:\n`);
  imageFiles.forEach((img, index) => {
    console.log(`   ${index + 1}. ${img.filename} → ${img.name}`);
  });
  console.log('');

  // STEP 1: Upload to Cloudinary
  console.log('═══════════════════════════════════════');
  console.log('STEP 1: Uploading to Cloudinary\n');

  const uploadedProducts = [];

  for (const img of imageFiles) {
    const imageUrl = await uploadImage(img.path, img.name);
    
    if (imageUrl) {
      uploadedProducts.push({
        name: img.name,
        imageUrl: imageUrl,
        price: getDefaultPrice(img.name)
      });
    }
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log(`\n   Uploaded: ${uploadedProducts.length}/${imageFiles.length}\n`);

  // STEP 2: Create products in database
  console.log('═══════════════════════════════════════');
  console.log('STEP 2: Adding to database\n');

  try {
    // Connect to MongoDB
    console.log('   Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pos-system', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('   ✅ Connected\n');

    const created = [];
    const updated = [];
    const failed = [];

    for (const product of uploadedProducts) {
      try {
        // Check if product exists
        let existingProduct = await Product.findOne({ name: product.name });

        if (existingProduct) {
          // Update existing product with new image
          existingProduct.imageUrl = product.imageUrl;
          existingProduct.category = 'beverages';
          existingProduct.isActive = true;
          await existingProduct.save();
          
          updated.push(product.name);
          console.log(`   🔄 Updated: ${product.name}`);
        } else {
          // Create new product
          const newProduct = new Product({
            name: product.name,
            sku: `BEV-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
            category: 'beverages',
            price: product.price,
            cost: product.price * 0.6,
            stock: 100,
            minStock: 10,
            description: `${product.name} beverage`,
            imageUrl: product.imageUrl,
            taxable: true,
            taxRate: 15,
            isActive: true
          });

          await newProduct.save();
          created.push(product.name);
          console.log(`   ✅ Created: ${product.name} (R${product.price.toFixed(2)})`);
        }
      } catch (error) {
        failed.push(product.name);
        console.log(`   ❌ Failed: ${product.name} - ${error.message}`);
      }
    }

    console.log('\n═══════════════════════════════════════');
    console.log('✅ COMPLETE!\n');
    console.log('📊 Summary:');
    console.log(`   • Images uploaded: ${uploadedProducts.length}`);
    console.log(`   • Products created: ${created.length}`);
    console.log(`   • Products updated: ${updated.length}`);
    console.log(`   • Failed: ${failed.length}`);
    console.log('═══════════════════════════════════════\n');

    if (created.length > 0) {
      console.log('🆕 New Products Created:');
      created.forEach((name, i) => {
        console.log(`   ${i + 1}. ${name}`);
      });
      console.log('');
    }

    if (updated.length > 0) {
      console.log('🔄 Products Updated:');
      updated.forEach((name, i) => {
        console.log(`   ${i + 1}. ${name}`);
      });
      console.log('');
    }

    console.log('🎉 Your beverages are now in the POS system!');
    console.log('   Go to POS → Select "Beverages" category to see them\n');

  } catch (error) {
    console.error('\n❌ Database Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB\n');
  }
}

// Run
uploadAndCreateBeverages().catch(error => {
  console.error('❌ Fatal Error:', error);
  process.exit(1);
});