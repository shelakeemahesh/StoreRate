import bcrypt from 'bcryptjs';
import { sequelize, User } from './models';

async function seed() {
  try {
    // Sync the database (creates tables if they do not exist)
    console.log('Syncing database schema...');
    await sequelize.sync({ alter: true });
    console.log('Database schema synced successfully.');

    // Check if admin already exists
    const adminEmail = 'admin@storeratingapp.com';
    const existingAdmin = await User.findOne({ where: { email: adminEmail } });

    if (existingAdmin) {
      console.log('Admin user already exists. Skipping seeding.');
      return;
    }

    // Seed admin user
    const hashedPassword = await bcrypt.hash('AdminPassword123!', 10);
    await User.create({
      name: 'System Administrator User', // 25 characters, valid [20, 60]
      email: adminEmail,
      password: hashedPassword,
      address: 'System Administrator HQ, 100 Main Street, Tech City',
      role: 'admin',
    });

    console.log('Seeded initial System Administrator user successfully.');
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    await sequelize.close();
  }
}

seed();
