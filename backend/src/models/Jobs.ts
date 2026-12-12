import mongoose, { Document, Schema } from "mongoose";

export interface IJob extends Document {
  title: string;
  company: string;
  location: string;
  type: "internal" | "external";
  description: string;
  salary?: number;
  skills?: string[];
  createdBy: mongoose.Types.ObjectId;
  employerStatus: "pending" | "approved" | "rejected";
  moderationStatus: "pending" | "approved" | "rejected";
  source: "manual" | "scraped";
  sourceName?: string;
  externalUrl?: string;
  offersSponsorship: boolean;
  sponsorshipLikelihood: "low" | "medium" | "high" | number;
  expiresAt?: Date;
  status: "active" | "expired";
  applications?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["internal", "external"],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    salary: {
      type: Number,
      min: 0,
    },
    skills: [{
      type: String,
      trim: true,
    }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    employerStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    moderationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    source: {
      type: String,
      enum: ["manual", "scraped"],
      required: true,
    },
    sourceName: {
      type: String,
      trim: true,
    },
    externalUrl: {
      type: String,
      trim: true,
    },
    offersSponsorship: {
      type: Boolean,
      default: false,
    },
    sponsorshipLikelihood: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low",
    },
    expiresAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["active", "expired"],
      default: "active",
    },
    applications: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
    }],
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Text index for keyword search on title, company, description
jobSchema.index({ title: "text", company: "text", description: "text" });

// Index for filtering by type and status
jobSchema.index({ type: 1, moderationStatus: 1, status: 1 });
// Index for employer status filtering
jobSchema.index({ employerStatus: 1 });
// Index for sponsorship filter
jobSchema.index({ offersSponsorship: 1, sponsorshipLikelihood: 1 });
// Index for expiry
jobSchema.index({ expiresAt: 1, status: 1 });

const Job = mongoose.model<IJob>("Job", jobSchema);export default Job;
