
import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  name: string;
  universityEmail: string;
  personalEmail: string;
  password: string;

  profileImage?: string;
  universityName?: string;
  course?: string;
  yearOfStudy?: number;
  graduationDate?: Date;
  pendingPersonalEmail?: string;
personalEmailChangeCodeHash?: string;
personalEmailChangeCodeExpires?: Date;
personalEmailChangeCodeAttempts: number;

  role: "student" | "employer" | "admin";

  employerStatus: "pending" | "approved" | "rejected";

  universityEmailVerified: boolean;
  personalEmailVerified: boolean;

  universityEmailCodeHash?: string;
  universityEmailCodeExpires?: Date;
  universityEmailCodeAttempts: number;

  personalEmailCodeHash?: string;
  personalEmailCodeExpires?: Date;
  personalEmailCodeAttempts: number;

  resetPasswordCodeHash?: string;
  resetPasswordCodeExpires?: Date;
  resetPasswordCodeAttempts: number;

  authVersion: number;

  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    universityEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254
    },

    personalEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    profileImage: {
      type: String,
      trim: true
    },

    universityName: {
      type: String,
      trim: true,
      maxlength: 150
    },

    course: {
      type: String,
      trim: true,
      maxlength: 150
    },

    yearOfStudy: {
      type: Number,
      min: 1,
      max: 8
    },

    graduationDate: {
      type: Date
    },

    role: {
      type: String,
      enum: ["student", "employer", "admin"],
      default: "student",
      required: true
    },

    employerStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },

    universityEmailVerified: {
      type: Boolean,
      default: false
    },

    personalEmailVerified: {
      type: Boolean,
      default: false
    },

    universityEmailCodeHash: String,
    universityEmailCodeExpires: Date,

    universityEmailCodeAttempts: {
      type: Number,
      default: 0
    },

    personalEmailCodeHash: String,
    personalEmailCodeExpires: Date,

    personalEmailCodeAttempts: {
      type: Number,
      default: 0
    },
    pendingPersonalEmail: {
  type: String,
  default: undefined
},
personalEmailChangeCodeHash: {
  type: String,
  select: false
},
personalEmailChangeCodeExpires: {
  type: Date,
  select: false
},
personalEmailChangeCodeAttempts: {
  type: Number,
  default: 0,
  select: false
},

    resetPasswordCodeHash: String,
    resetPasswordCodeExpires: Date,

    resetPasswordCodeAttempts: {
      type: Number,
      default: 0
    },

    authVersion: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    strict: true
  }
  
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
