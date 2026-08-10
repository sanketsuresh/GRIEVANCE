const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is required');
}

if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_EMAIL) {
  throw new Error(
    'ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_EMAIL are required'
  );
}

const adminSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

const Admin = mongoose.model('Admin', adminSchema);

async function createAdmin() {
  try {
    await mongoose.connect(MONGODB_URI);

    console.log('Connected to MongoDB');

    const existingAdmin = await Admin.findOne({
      username: ADMIN_USERNAME,
    });

    if (existingAdmin) {
      console.log('Admin user already exists.');
      console.log('No password was changed.');
      return;
    }

    const admin = new Admin({
      username: ADMIN_USERNAME,
      password: ADMIN_PASSWORD,
      email: ADMIN_EMAIL,
    });

    await admin.save();

    console.log('Admin user created successfully.');
    console.log(`Username: ${ADMIN_USERNAME}`);
    console.log('Password: [hidden]');
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

createAdmin();