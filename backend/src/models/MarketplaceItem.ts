import mongoose, { Document, Schema } from "mongoose";

export interface IMarketplaceItem extends Document {
  title: string;
  description: string;
  price: number;
  category: string;
  condition: "new" | "like-new" | "good" | "fair";
  images: string[];
  location: string;
  seller: mongoose.Types.ObjectId;
  isSold: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const marketplaceItemSchema = new Schema<IMarketplaceItem>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    condition: {
      type: String,
      enum: ["new", "like-new", "good", "fair"],
      required: true,
    },

    images: {
      type: [String],
      default: [],
    },

    location: {
      type: String,
      required: true,
      trim: true,
    },

    seller: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isSold: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const MarketplaceItem = mongoose.model<IMarketplaceItem>(
  "MarketplaceItem",
  marketplaceItemSchema
);

export default MarketplaceItem;