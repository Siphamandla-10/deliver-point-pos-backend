// bulk-upload-images-v2.js
// Upload multiple images to Cloudinary (with subfolder support)

require('dotenv').config();
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Folder containing your images
const IMAGES_FOLDER = './product-images';

// Function to get all image files recursively
function getAllImageFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      // Recursively scan subdirectories
      getAllImageFiles(filePath, fileList);
    } else {
      // Check if it's an image file
      const ext = path.extname(file).toLowerCase();
      if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
        fileList.push(filePath);
      }
    }
  });

  return fileList;
}

// Function to upload a single image
async function uploadImage(imagePath) {
  try {
    const result = await cloudinary.uploader.upload(imagePath, {
      folder: 'pos-products',
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' }
      ]
    });

    console.log(`✅ Uploaded: ${path.basename(imagePath)}`);
    console.log(`   URL: ${result.secure_url}`);
    console.log(`   Public ID: ${result.public_id}\n`);

    return {
      filename: path.basename(imagePath, path.extname(imagePath)),
      originalPath: imagePath,
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch (error) {
    console.error(`❌ Failed to upload ${imagePath}:`, error.message);
    return null;
  }
}

// Main function to upload all images
async function bulkUpload() {
  console.log('🚀 Starting bulk image upload to Cloudinary...\n');

  // Check if images folder exists
  if (!fs.existsSync(IMAGES_FOLDER)) {
    console.error(`❌ Folder not found: ${IMAGES_FOLDER}`);
    console.log('\n📁 Please create the folder and add your images:');
    console.log(`   mkdir ${IMAGES_FOLDER}`);
    console.log(`   Then add your product images to this folder\n`);
    return;
  }

  // Get all image files (including subfolders)
  const imageFiles = getAllImageFiles(IMAGES_FOLDER);

  if (imageFiles.length === 0) {
    console.log(`❌ No images found in ${IMAGES_FOLDER} or its subfolders`);
    console.log('   Supported formats: JPG, JPEG, PNG, WEBP\n');
    
    // Show folder structure
    console.log('📁 Current folder structure:');
    const files = fs.readdirSync(IMAGES_FOLDER);
    if (files.length === 0) {
      console.log('   (empty)\n');
    } else {
      files.forEach(file => {
        const filePath = path.join(IMAGES_FOLDER, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
          console.log(`   📁 ${file}/`);
          const subFiles = fs.readdirSync(filePath);
          subFiles.forEach(subFile => {
            console.log(`      - ${subFile}`);
          });
        } else {
          console.log(`   📄 ${file}`);
        }
      });
      console.log('');
    }
    return;
  }

  console.log(`📸 Found ${imageFiles.length} images to upload`);
  console.log('   (including images in subfolders)\n');

  // Upload all images
  const results = [];
  for (const imagePath of imageFiles) {
    const result = await uploadImage(imagePath);
    if (result) {
      results.push(result);
    }
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  // Save results to JSON file
  const outputFile = './uploaded-images.json';
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2));

  console.log('═══════════════════════════════════════');
  console.log(`✅ Upload complete!`);
  console.log(`   Total uploaded: ${results.length}/${imageFiles.length}`);
  console.log(`   Results saved to: ${outputFile}`);
  console.log('═══════════════════════════════════════\n');

  // Display summary
  console.log('📋 Uploaded Images:');
  results.forEach((img, index) => {
    console.log(`   ${index + 1}. ${img.filename}`);
  });

  console.log('\n💡 Next steps:');
  console.log('   1. Check uploaded-images.json for all image URLs');
  console.log('   2. Use create-products-with-images.js to create products');
  console.log('   3. Or manually create products using these URLs\n');
}

// Run the upload
bulkUpload().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});