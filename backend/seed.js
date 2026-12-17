import mongoose from 'mongoose';
import User from './src/models/User.js';
import config from './src/config/config.js';

/**
 * Seed the database with test users
 * WARNING: Only for development! Never run in production!
 */
async function seed() {
  try {
    // CRITICAL: Prevent running in production
    if (process.env.NODE_ENV === 'production') {
      console.error('❌ ERROR: Cannot run seed script in production!');
      console.error('💡 This script contains hardcoded test credentials and is for development only.');
      process.exit(1);
    }

    // Additional safety check for production-like URIs
    if (config.mongoUri.includes('mongodb+srv://') || config.mongoUri.includes('production')) {
      console.warn('⚠️  WARNING: You are connected to a cloud/production database!');
      console.warn('💡 Seed script should only be used with local development databases.');
      console.warn('');
      
      // Require explicit confirmation for cloud databases
      const readline = await import('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });
      
      return new Promise((resolve) => {
        rl.question('Are you sure you want to seed a cloud database? (yes/no): ', async (answer) => {
          rl.close();
          if (answer.toLowerCase() !== 'yes') {
            console.log('❌ Seed cancelled.');
            process.exit(0);
          }
          await performSeed();
          resolve();
        });
      });
    }

    await performSeed();
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

async function performSeed() {
  try {
    // Connect to MongoDB with same options as the server
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected');

    // Check if users already exist
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      console.log(`⚠️  Database already has ${existingUsers} users. Skipping seed.`);
      console.log('💡 To reseed, delete existing users first or drop the database.');
      await mongoose.connection.close();
      process.exit(0);
    }

    // Create test users
    const users = [
      {
        username: 'admin',
        email: 'admin@example.com',
        password: 'admin123',
        country: 'Ghana',
        role: 'admin',
        isActive: true,
        points: 1000
      },
      {
        username: 'verifier',
        email: 'verifier@example.com',
        password: 'verifier123',
        country: 'Nigeria',
        role: 'verifier',
        isActive: true,
        points: 500
      },
      {
        username: 'contributor',
        email: 'contributor@example.com',
        password: 'contributor123',
        country: 'Kenya',
        role: 'contributor',
        isActive: true,
        points: 100
      },
      {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        country: 'South Africa',
        role: 'contributor',
        isActive: true,
        points: 50
      }
    ];

    console.log('\n🌱 Seeding users...\n');

    for (const userData of users) {
      const user = await User.create(userData);
      console.log(`✅ Created user: ${user.username} (${user.role})`);
    }

    console.log('\n✨ Seeding complete!\n');
    console.log('═══════════════════════════════════════════════════════');
    console.log('📋 TEST CREDENTIALS');
    console.log('═══════════════════════════════════════════════════════\n');
    
    console.log('👤 Admin User:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    console.log('   Role:     admin\n');
    
    console.log('👤 Verifier User:');
    console.log('   Username: verifier');
    console.log('   Password: verifier123');
    console.log('   Role:     verifier\n');
    
    console.log('👤 Contributor User:');
    console.log('   Username: contributor');
    console.log('   Password: contributor123');
    console.log('   Role:     contributor\n');
    
    console.log('👤 Test User:');
    console.log('   Username: testuser');
    console.log('   Password: password123');
    console.log('   Role:     contributor\n');
    
    console.log('═══════════════════════════════════════════════════════');
    console.log('🌐 Login at: http://localhost:3000/auth');
    console.log('═══════════════════════════════════════════════════════\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error in seed operation:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seed();
