import mongoose, { Schema } from "mongoose";
const pendingRegistrationSchema = new Schema({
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
}, {
    timestamps: true,
    strict: true,
});
const PendingRegistration = mongoose.models.PendingRegistration ||
    mongoose.model("PendingRegistration", pendingRegistrationSchema);
export default PendingRegistration;
//# sourceMappingURL=PendingRegistration.js.map