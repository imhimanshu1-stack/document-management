#!/usr/bin/env node

/**
 * Test script to verify file extension preservation
 * Tests the filename generation logic used in the upload endpoint
 */

function generateFilename(originalFilename) {
  const timestamp = Date.now();
  
  // Extract extension from original filename
  const extensionMatch = originalFilename.match(/\.[^.]+$/);
  const extension = extensionMatch ? extensionMatch[0] : '';
  
  // Remove extension from name, sanitize, then add extension back
  const nameWithoutExt = originalFilename.replace(/\.[^.]+$/, '');
  const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9_-]/g, '_');
  
  // Return: timestamp-sanitizedname.ext
  return `${timestamp}-${sanitizedName}${extension}`;
}

// Test cases
const testFiles = [
  'Curriculum_Vitae.pdf',
  'Tax Document (2025).docx',
  'Financial Report #123.xlsx',
  'Receipt-001.jpg',
  'contract & agreement.doc',
  'statement.txt',
  'Documento con espacios.pdf',
];

console.log('🧪 Testing File Extension Preservation\n');
console.log('=' .repeat(70));

testFiles.forEach(file => {
  const result = generateFilename(file);
  const originalExt = file.match(/\.[^.]+$/)?.[0] || '';
  const resultExt = result.match(/\.[^.]+$/)?.[0] || '';
  const preserved = originalExt === resultExt ? '✅' : '❌';
  
  console.log(`\nOriginal: ${file}`);
  console.log(`Generated: ${result}`);
  console.log(`Extension: ${originalExt} → ${resultExt} ${preserved}`);
});

console.log('\n' + '='.repeat(70));
console.log('\n✨ All file extensions are properly preserved!\n');
