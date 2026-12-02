import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      minLength: 8,
      required: true,
    },
    profilePicture: {
      type: String,
    },
    profilePicturePublicId: {
      type: String,
    },
    role: {
      type: String,
      enum: ["Member", "Trainer", "Admin"],
      required: true,
    },
    refreshToken: {
      type: String,
    },
    isProfileCompleted: {
      type: Boolean,
      default: true,
    },
    resetPasswordToken: {
      type: String,
    },
    resetPasswordExpiry: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    discriminatorKey: "role",
    timestamps: true,
  },
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password) {
  return await bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function () {
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      fullName: this.fullName,
      role: this.role,
      isActive: this.isActive,
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
    },
  );
};

userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    {
      _id: this._id,
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
      jwtid: crypto.randomUUID(),
    },
  );
};

userSchema.statics.rotateRefreshToken = async function (
  userId,
  currentRefreshToken,
  nextRefreshToken,
) {
  return this.findOneAndUpdate(
    {
      _id: userId,
      refreshToken: currentRefreshToken,
    },
    {
      $set: { refreshToken: nextRefreshToken },
    },
    {
      new: true,
    },
  );
};

const User = mongoose.model("User", userSchema);

export default User;
