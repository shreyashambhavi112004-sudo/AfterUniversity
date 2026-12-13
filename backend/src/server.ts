import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";import authRoutes from "./routes/authRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import jobImportRoutes from "./routes/jobImportRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/job-import", jobImportRoutes);
app.use("/api/marketplace", marketplaceRoutes);

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI as string)
  .then(() => {
    console.log("MongoDB connected!");
  })
  .catch((error: unknown) => {
    console.log("MongoDB connection error:", error);
  });

app.get("/", (_req, res) => {
  res.send("Backend is running!");
});

app.get("/api/test", (_req, res) => {
  res.json({
    message: "Hello from the backend!",
  });
});


app.listen(5000, () => {
  console.log("Server running on port 5000");
});