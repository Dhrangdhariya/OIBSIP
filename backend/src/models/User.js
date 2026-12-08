const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerifyTokenHash: String,
    emailVerifyExpires: Date,

    resetPasswordTokenHash: String,
    resetPasswordExpires: Date,
  },
  { timestamps: true },
);

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.createEmailVerifyToken = function createEmailVerifyToken() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  this.emailVerifyTokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  const minutes = Number(process.env.EMAIL_VERIFY_TOKEN_EXPIRES_MIN || 60);
  this.emailVerifyExpires = new Date(Date.now() + minutes * 60 * 1000);
  return rawToken;
};

userSchema.methods.createPasswordResetToken =
  function createPasswordResetToken() {
    const rawToken = crypto.randomBytes(32).toString("hex");
    this.resetPasswordTokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    const minutes = Number(process.env.RESET_PASSWORD_TOKEN_EXPIRES_MIN || 30);
    this.resetPasswordExpires = new Date(Date.now() + minutes * 60 * 1000);
    return rawToken;
  };

module.exports = mongoose.model("User", userSchema);
