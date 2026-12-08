require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

async function run() {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!email || !password) {
    console.error("Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in .env first");
    process.exit(1);
  }

  await connectDB();

  let admin = await User.findOne({ email: email.toLowerCase() });

  if (admin) {
    admin.password = password;
    admin.role = "admin";
    admin.isEmailVerified = true;
    await admin.save();
    console.log(`Updated existing admin: ${admin.email}`);
  } else {
    admin = await User.create({
      name: "Admin",
      email,
      password,
      role: "admin",
      isEmailVerified: true,
    });
    console.log(`Created admin: ${admin.email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
