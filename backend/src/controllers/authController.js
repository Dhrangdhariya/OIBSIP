const crypto = require("crypto");
const validator = require("validator");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const generateToken = require("../utils/generateToken");

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }
    if (!validator.isEmail(email)) {
      return res
        .status(400)
        .json({ message: "Please provide a valid email address" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res
        .status(409)
        .json({ message: "An account with that email already exists" });
    }

    const user = new User({ name, email, password, phone, role: "user" });
    const rawToken = user.createEmailVerifyToken();
    await user.save();

    const verifyUrl = `${CLIENT_URL}/verify-email/${rawToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Verify your email - Pizza Place",
        html: `
          <p>Hi ${user.name},</p>
          <p>Thanks for signing up. Please verify your email to activate your account:</p>
          <p><a href="${verifyUrl}">${verifyUrl}</a></p>
          <p>This link expires in ${process.env.EMAIL_VERIFY_TOKEN_EXPIRES_MIN || 60} minutes.</p>
        `,
      });
    } catch (mailErr) {
      console.error("Failed to send verification email:", mailErr.message);
    }

    return res.status(201).json({
      message:
        "Registered successfully. Check your email to verify your account.",
    });
  } catch (err) {
    next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { token } = req.params;
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      emailVerifyTokenHash: tokenHash,
      emailVerifyExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Verification link is invalid or has expired" });
    }

    user.isEmailVerified = true;
    user.emailVerifyTokenHash = undefined;
    user.emailVerifyExpires = undefined;
    await user.save();

    return res.json({ message: "Email verified. You can now log in." });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
      role: "user",
    }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isEmailVerified) {
      return res
        .status(403)
        .json({ message: "Please verify your email before logging in" });
    }

    const token = generateToken(user._id, user.role);

    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const genericResponse = {
      message:
        "If an account exists for that email, a reset link has been sent.",
    };

    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({
      email: email.toLowerCase(),
      role: "user",
    });
    if (!user) return res.json(genericResponse);

    const rawToken = user.createPasswordResetToken();
    await user.save();

    const resetUrl = `${CLIENT_URL}/reset-password/${rawToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your password - Pizza Place",
        html: `
          <p>Hi ${user.name},</p>
          <p>We received a request to reset your password. Click below to set a new one:</p>
          <p><a href="${resetUrl}">${resetUrl}</a></p>
          <p>This link expires in ${process.env.RESET_PASSWORD_TOKEN_EXPIRES_MIN || 30} minutes.
             If you didn't request this, you can ignore this email.</p>
        `,
      });
    } catch (mailErr) {
      console.error("Failed to send password reset email:", mailErr.message);
    }

    return res.json(genericResponse);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Reset link is invalid or has expired" });
    }

    user.password = password; // re-hashed by the pre-save hook
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({
      message: "Password updated. You can now log in with your new password.",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  verifyEmail,
  login,
  forgotPassword,
  resetPassword,
};
