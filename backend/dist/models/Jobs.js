import mongoose, { Schema } from "mongoose";
const jobSchema = new Schema({
    title: {
        type: String,
        required: true,
        trime: true,
    },
    company: {
        type: String,
        required: true,
        trim: true,
    },
    location: {
        type: String,
        required: true,
        trim: true,
    },
    type: {
        type: String,
        enum: ["full-time", "part-time", "internship", "placement"],
        required: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    salary: {
        type: String,
        trim: true,
    },
    skills: {
        type: [String],
        default: [],
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
}, {
    timestamps: true,
});
const Job = mongoose.model("Job", jobSchema);
export default Job;
//# sourceMappingURL=Jobs.js.map