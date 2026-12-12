
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            minlength: 6
        },

        role: {
            type: String,
            enum: ["donor", "ngo", "admin"],
            required: true,
            default: "donor"
        },

        verified: {
            type: Boolean,
            default: false
        },

        phone: {
            type: String,
            default: ""
        },

        address: {
            type: String,
            default: ""
        },
        verificationStatus: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        },

        rejectionReason: {
            type: String,
            default: null
        },
        location: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },
            coordinates: {
                type: [Number],
                default: [0, 0]
            }
        }
    },
    {
        timestamps: true
    }
);

userSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("User", userSchema);
