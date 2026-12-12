import mongoose, { Document, Schema } from "mongoose";

export interface IApplication extends Document {
  student: mongoose.Types.ObjectId;
  job: mongoose.Types.ObjectId;
  status: "applied" | "shortlisted" | "rejected" | "withdrawn";
  coverNote?: string;
  cvUrl?: string;
  appliedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    status: {
      type: String,
      enum: ["applied", "shortlisted", "rejected", "withdrawn"],
      default: "applied",
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    cvUrl: {
      type: String,
      trim: true,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Unique index: student can only apply once per job
applicationSchema.index({ student: 1, job: 1 }, { unique: true });

const Application = mongoose.model<IApplication>("Application", applicationSchema);export default Application;
