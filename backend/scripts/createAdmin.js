const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
require('../config/env');

const run = async () => {
  const name = process.env.ADMIN_NAME || 'ChargeShare Administrator';
  const email = (process.env.ADMIN_EMAIL || 'admin@chargeshare.in').toLowerCase().trim();
  const phone = process.env.ADMIN_PHONE || '9000000001';
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    console.error('Error: Set ADMIN_PASSWORD (min 8 characters) in backend/.env before running create-admin.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    existing.role = 'admin';
    existing.name = name;
    existing.phone = phone;
    existing.passwordHash = passwordHash;
    existing.isActive = true;
    existing.isEmailVerified = true;
    await existing.save();
    console.log(`Updated existing admin account: ${email}`);
  } else {
    await User.create({
      name,
      email,
      phone,
      passwordHash,
      role: 'admin',
      isActive: true,
      isEmailVerified: true,
    });
    console.log(`Created admin account: ${email}`);
  }

  process.exit(0);
};

run().catch((err) => {
  console.error('Failed to create admin:', err);
  process.exit(1);
});
