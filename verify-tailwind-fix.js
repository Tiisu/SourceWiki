#!/usr/bin/env node

/**
 * Verification script for Tailwind CSS build integration
 * Tests that Tailwind classes are properly generated in the build output
 */

const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = path.join(__dirname, 'frontend');
const DIST_DIR = path.join(FRONTEND_DIR, 'dist', 'assets');

// Classes that were broken before the fix
const TEST_CLASSES = [
  { name: 'text-4xl', pattern: /\.text-4xl\{[^}]*font-size:\s*2\.25rem[^}]*\}/, description: 'Large text (36px)' },
  { name: 'from-blue-50', pattern: /\.from-blue-50\{[^}]*--tw-gradient-from[^}]*\}/, description: 'Gradient start color' },
  { name: 'to-purple-50', pattern: /\.to-purple-50\{[^}]*--tw-gradient-to[^}]*\}/, description: 'Gradient end color' },
  { name: 'bg-gradient-to-br', pattern: /\.bg-gradient-to-br\{[^}]*background-image[^}]*\}/, description: 'Gradient direction' },
  { name: 'grid-cols-3', pattern: /\.grid-cols-3\{[^}]*grid-template-columns[^}]*\}/, description: 'Grid layout' },
  { name: 'h-9', pattern: /\.h-9\{[^}]*height[^}]*\}/, description: 'Fixed height' },
  { name: '@keyframes enter', pattern: /@keyframes enter/, description: 'Animation enter keyframe' },
  { name: '@keyframes exit', pattern: /@keyframes exit/, description: 'Animation exit keyframe' },
  { name: 'animate-in', pattern: /animate-in/, description: 'Animation enter utility (from tailwindcss-animate)' },
  { name: 'fade-in', pattern: /fade-in/, description: 'Fade in animation (from tailwindcss-animate)' },
];

console.log('🔍 Verifying Tailwind CSS Integration\n');

// Check if build exists
if (!fs.existsSync(DIST_DIR)) {
  console.error('❌ Build directory not found. Run `npm run build` first.');
  process.exit(1);
}

// Find CSS file
const files = fs.readdirSync(DIST_DIR);
const cssFile = files.find(f => f.endsWith('.css'));

if (!cssFile) {
  console.error('❌ No CSS file found in build output.');
  process.exit(1);
}

console.log(`📄 Checking CSS file: ${cssFile}\n`);

const cssContent = fs.readFileSync(path.join(DIST_DIR, cssFile), 'utf-8');
let allPassed = true;

// Test each class
TEST_CLASSES.forEach(({ name, pattern, description }) => {
  const match = cssContent.match(pattern);
  if (match) {
    console.log(`✅ ${name.padEnd(20)} - ${description}`);
  } else {
    console.log(`❌ ${name.padEnd(20)} - ${description} (NOT FOUND)`);
    allPassed = false;
  }
});

console.log('\n' + '='.repeat(60));

if (allPassed) {
  console.log('✅ All Tailwind classes verified successfully!');
  console.log('\nTailwind CSS is now properly integrated into the build.');
  console.log('Previously missing classes like text-4xl and gradients now work.');
  process.exit(0);
} else {
  console.log('❌ Some Tailwind classes are missing.');
  console.log('The build may not have run correctly.');
  process.exit(1);
}
