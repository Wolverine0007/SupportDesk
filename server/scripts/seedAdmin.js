require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  const name = (process.env.ADMIN_NAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!name || !email || !password) {
    console.error(
      'Missing required environment variables: ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.'
    );
    process.exit(1);
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    console.error('ADMIN_EMAIL must be a valid email address.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      existing.name = name;
      existing.password = password;
      await existing.save();
      console.log(`Promoted existing account (${email}) to admin.`);
    } else {
      console.log(`Admin account (${email}) already exists. No changes made.`);
    }
  } else {
    await User.create({
      name,
      email,
      password,
      role: 'admin',
    });
    console.log(`Admin account created successfully for ${email}.`);
  }
};

seedAdmin()
  .catch((err) => {
    console.error('Admin seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });
