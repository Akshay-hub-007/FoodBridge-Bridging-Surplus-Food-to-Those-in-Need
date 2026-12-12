
const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
    {
        donor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        foodType: {
            type: String,
            enum: ["veg", "non-veg"],
            required: true
        },

        image: {
            type: String,
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        },


        status: {
            type: String,
            enum: [
                "Available",
                "Claim Requested",
                "Claimed",
                "Picked up",
                "Expired",
                "Cancelled"
            ],
            default: "Available"
        },

        claimedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        claimRequestedAt: {
            type: Date,
            default: null
        },

        claimedAt: {
            type: Date,
            default: null
        },

        pickedUpAt: {
            type: Date,
            default: null
        },

        image: {
            type: String,
            required: true
        },

        imagePublicId: {
            type: String,
            default: null
        },

        address: {
            type: String,
            default: ""
        },

        location: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },
            coordinates: {
                type: [Number],
                required: true
            }
        }
    },
    {
        timestamps: true
    }
);

donationSchema.index({ location: "2dsphere" });

donationSchema.index({ donor: 1 });

donationSchema.index({ status: 1, expiresAt: 1 });

module.exports = mongoose.model("Donation", donationSchema);
