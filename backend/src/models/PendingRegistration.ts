
import mongoose, { Document, Schema } from "mongoose";

export interface IPendingRegistration extends Document {
  name: string;
  universityEmail: string;
  personalEmail: string;
  password: string;

  profileImage?: string;
  universityName?: string;
  course?: string;
  yearOfStudy?: number;
  graduationDate?: Date;

  universityEmailVerified: boolean;
  personalEmailVerified: boolean;

  universityEmailCodeHash?: string;
  universityEmailCodeExpires?: Date;
  universityEmailCodeAttempts: number;

  personalEmailCodeHash?: string;
  personalEmailCodeExpires?: Date;
  personalEmailCodeAttempts: number;

  createdAt: Date;
  updatedAt: Date;
}

const pendingRegistrationSchema =
  new Schema<IPendingRegistration>(
    {
      name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
      },
      universityEmail: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
      },
      personalEmail: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254,
      },
      password: {
        type: String,
        required: true,
        select: false,
      },

      profileImage: { type: String, trim: true },
      universityName: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      course: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      yearOfStudy: {
        type: Number,
        min: 1,
        max: 8,
      },
      graduationDate: { type: Date },

      universityEmailVerified: {
        type: Boolean,
        default: false,
      },
      personalEmailVerified: {
        type: Boolean,
        default: false,
      },

      universityEmailCodeHash: String,
      universityEmailCodeExpires: Date,
      universityEmailCodeAttempts: {
        type: Number,
        default: 0,
      },

      personalEmailCodeHash: String,
      personalEmailCodeExpires: Date,
      personalEmailCodeAttempts: {
        type: Number,
        default: 0,
      },
    },
    {
      timestamps: true,
      strict: true,
    }
  );

const PendingRegistration =
  mongoose.models.PendingRegistration ||
  mongoose.model<IPendingRegistration>(
    "PendingRegistration",
    pendingRegistrationSchema
  );

export default PendingRegistration;
