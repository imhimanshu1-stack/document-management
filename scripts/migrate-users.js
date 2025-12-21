const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const bcrypt = require('bcrypt');

const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "taxuser", 
  password: "taxpass",
  database: "taxcontrol",
  connectionLimit: 20
});

const prisma = new PrismaClient({ adapter });

async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

async function seedUsers() {
  try {
    console.log('🚀 Starting user security migration...');

    // Delete all existing users (since they have plain text passwords)
    await prisma.user.deleteMany();
    console.log('🗑️ Cleared existing users');

    // Create secure admin user
    const adminPassword = await hashPassword('AMiMeMandan2025');
    const adminUser = await prisma.user.create({
      data: {
        name: 'Galo Castrillon',
        email: 'galo@castrillon.net',
        password: adminPassword,
        role: 'Admin',
        avatar: 'https://picsum.photos/seed/0/40/40'
      }
    });
    console.log('✅ Created admin user:', adminUser.email);

    // Create secure operator user
    const operatorPassword = await hashPassword('password123');
    const operatorUser = await prisma.user.create({
      data: {
        name: 'Mauricio Beltrán',
        email: 'mauricio.beltran@geeekgamerworker.com',
        password: operatorPassword,
        role: 'Operator',
        avatar: 'https://picsum.photos/seed/1/40/40'
      }
    });
    console.log('✅ Created operator user:', operatorUser.email);

    // Create a test user with secure password
    const testPassword = await hashPassword('testuser123');
    const testUser = await prisma.user.create({
      data: {
        name: 'Test User',
        email: 'test@example.com',
        password: testPassword,
        role: 'Lector',
        avatar: 'https://picsum.photos/seed/2/40/40'
      }
    });
    console.log('✅ Created test user:', testUser.email);

    console.log('\n🎉 User security migration completed successfully!');
    console.log('\n📋 Login credentials:');
    console.log('Admin: galo@castrillon.net / AMiMeMandan2025');
    console.log('Operator: mauricio.beltran@geeekgamerworker.com / password123'); 
    console.log('Test User: test@example.com / testuser123');

  } catch (error) {
    console.error('❌ Error during user migration:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
seedUsers();