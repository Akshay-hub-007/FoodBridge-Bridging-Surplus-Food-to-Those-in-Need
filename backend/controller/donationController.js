
const Donation = require("../model/Donation");
const User = require("../model/User");
const mongoose = require("mongoose");
const cloudinary = require("../config/clodinary");
const uploadImage = require("../utils/uploadImage");
const notifyNearbyNGOs = require("../utils/notifyNearbyNGOs");
const { getIO } = require("../socket");

// CREATE DONATION
exports.createDonation = async (req, res) => {
    let uploadedImage = null;

    try {
        const {
            title,
            description,
            quantity,
            foodType,
            expiresAt,
            longitude,
            latitude,
            address
        } = req.body;

        // Validate required fields
        if (
            !title ||
            !quantity ||
            !foodType ||
            !expiresAt ||
            longitude === undefined ||
            latitude === undefined ||
            !req.file
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields and food image must be provided"
            });
        }

        const qty = Number(quantity);
        const lng = Number(longitude);
        const lat = Number(latitude);
        const expiry = new Date(expiresAt);

        if (!Number.isFinite(qty) || qty < 1 || !Number.isInteger(qty)) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        if (!["veg", "non-veg"].includes(foodType)) {
            return res.status(400).json({
                success: false,
                message: "Food type must be veg or non-veg"
            });
        }

        if (
            !Number.isFinite(lng) ||
            !Number.isFinite(lat) ||
            lng < -180 ||
            lng > 180 ||
            lat < -90 ||
            lat > 90
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid longitude or latitude"
            });
        }

        if (Number.isNaN(expiry.getTime()) || expiry <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Pickup deadline must be in the future"
            });
        }

        // Upload image
        uploadedImage = await uploadImage(req.file.buffer);

        // Create donation
        const donation = await Donation.create({
            donor: req.user.id,
            title,
            description,
            quantity: qty,
            foodType,
            image: uploadedImage.url,
            imagePublicId: uploadedImage.publicId,
            expiresAt: expiry,
            address: typeof address === "string" ? address.trim() : "",
            location: {
                type: "Point",
                coordinates: [lng, lat]
            }
        });
        // Notify nearby NGOs
        notifyNearbyNGOs(donation);
        return res.status(201).json({
            success: true,
            message: "Food donation created successfully",
            donation
        });

    } catch (error) {
        // Clean up image if database creation fails
        if (uploadedImage?.publicId) {
            await cloudinary.uploader
                .destroy(uploadedImage.publicId)
                .catch(() => { });
        }

        console.error("Create donation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create donation"
        });
    }
};


// GET MY DONATIONS
exports.getMyDonations = async (req, res) => {
    try {
        const donations = await Donation.find({
            donor: req.user.id
        })
            .populate("claimedBy", "name email phone")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch donations"
        });
    }
};


// GET SINGLE DONATION
exports.getDonationById = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id)
            .populate("donor", "name email phone")
            .populate("claimedBy", "name email phone");

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found"
            });
        }

        return res.status(200).json({
            success: true,
            donation
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch donation"
        });
    }
};


// UPDATE DONATION
exports.updateDonation = async (req, res) => {
    let uploadedImage = null;

    try {
        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found"
            });
        }

        // Only the owner can update
        if (donation.donor.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You cannot update this donation"
            });
        }

        if (donation.status !== "Available") {
            return res.status(400).json({
                success: false,
                message: "Only available donations can be updated"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "quantity",
            "foodType",
            "expiresAt"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                donation[field] = req.body[field];
            }
        }

        if (donation.quantity < 1 ||
            !Number.isInteger(Number(donation.quantity))) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer"
            });
        }

        if (!["veg", "non-veg"].includes(donation.foodType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid food type"
            });
        }

        if (new Date(donation.expiresAt) <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Pickup deadline must be in the future"
            });
        }

        if (req.file) {
            uploadedImage = await uploadImage(req.file.buffer);

            const oldPublicId = donation.imagePublicId;

            donation.image = uploadedImage.url;
            donation.imagePublicId = uploadedImage.publicId;

            // Remove old image after successful replacement
            if (oldPublicId) {
                await cloudinary.uploader.destroy(oldPublicId);
            }
        }

        await donation.save();

        return res.status(200).json({
            success: true,
            message: "Donation updated successfully",
            donation
        });

    } catch (error) {
        if (uploadedImage?.publicId) {
            await cloudinary.uploader
                .destroy(uploadedImage.publicId)
                .catch(() => { });
        }

        console.error("Update donation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update donation"
        });
    }
};


// DELETE DONATION
exports.deleteDonation = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "Donation not found"
            });
        }

        if (donation.donor.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this donation"
            });
        }

        if (donation.status !== "Available") {
            return res.status(400).json({
                success: false,
                message: "Only available donations can be deleted"
            });
        }

        await Donation.deleteOne({ _id: donation._id });

        if (donation.imagePublicId) {
            await cloudinary.uploader
                .destroy(donation.imagePublicId)
                .catch((error) => {
                    console.error("Cloudinary cleanup failed:", error);
                });
        }

        return res.status(200).json({
            success: true,
            message: "Donation deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to delete donation"
        });
    }
};

exports.getNearbyDonations = async (req, res) => {
    try {
        const { lat, lng, maxDistance = 5000 } = req.query;

        const latitude = Number(lat);
        const longitude = Number(lng);
        const distance = Number(maxDistance);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180 ||
            !Number.isFinite(distance) ||
            distance <= 0 ||
            distance > 50000
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid location or distance"
            });
        }

        // Only verified NGOs can search nearby donations
        const donations = await Donation.find({
            status: "Available",
            expiresAt: { $gt: new Date() },
            location: {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [longitude, latitude]
                    },
                    $maxDistance: distance
                }
            }
        })
            .populate("donor", "name phone")
            .limit(100);

        return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        console.error("Nearby donations error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch nearby donations"
        });
    }
};

exports.claimDonation = async (req, res) => {
    try {
        const donationId = req.params.id;
        const ngoId = req.user.id;

        if (!mongoose.isValidObjectId(donationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid donation ID"
            });
        }

        // Verify NGO
        const ngo = await User.findById(ngoId);

        if (!ngo || ngo.role !== "ngo" || !ngo.verified) {
            return res.status(403).json({
                success: false,
                message: "Only verified NGOs can claim donations"
            });
        }

        // Atomic update
        const donation = await Donation.findOneAndUpdate(
            {
                _id: donationId,
                status: "Available",
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    status: "Claim Requested",
                    claimedBy: ngoId,
                    claimRequestedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!donation) {
            return res.status(409).json({
                success: false,
                message: "Donation is unavailable or already requested"
            });
        }

        getIO().to(`user:${donation.donor}`).emit(
            "claim-requested",
            {
                message: "An NGO has requested your food donation!",
                donationId: donation._id,
                ngoId: ngoId,
                donationTitle: donation.title
            }
        );
        return res.status(200).json({
            success: true,
            message: "Donation claim requested successfully",
            donation
        });

    } catch (error) {
        console.error("Claim error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to request donation"
        });
    }
};


exports.decideClaim = async (req, res) => {
    try {
        const { decision } = req.body;
        
        if (!["approve", "reject"].includes(decision)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim decision"
            });
        }

        const now = new Date();

        const donation = await Donation.findOne({
            _id: req.params.id,
            donor: req.user.id,
            status: "Claim Requested"
        });

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: "No pending claim request found"
            });
        }
        const ngoId = donation.claimedBy.toString();
        if (donation.expiresAt <= now) {
            await Donation.updateOne(
                {
                    _id: donation._id,
                    status: "Claim Requested"
                },
                {
                    $set: { status: "Expired" }
                }
            );

            return res.status(400).json({
                success: false,
                message: "Donation has expired"
            });
        }

        const update = decision === "approve"
            ? {
                $set: {
                    status: "Claimed",
                    claimedAt: now
                }
            }
            : {
                $set: {
                    status: "Available",
                    claimedBy: null,
                    claimRequestedAt: null
                }
            };

        const updatedDonation = await Donation.findOneAndUpdate(
            {
                _id: donation._id,
                donor: req.user.id,
                status: "Claim Requested",
                expiresAt: { $gt: now }
            },
            update,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedDonation) {
            return res.status(409).json({
                success: false,
                message: "Claim request has already changed"
            });
        }
        getIO().to(`user:${ngoId}`).emit(
            decision === "approve" ? "claim-approved" : "claim-rejected",
            {
                message: decision === "approve"
                    ? "Your food donation request was approved!"
                    : "Your food donation request was rejected.",
                donationId: updatedDonation._id,
                status: updatedDonation.status
            }
        );
        return res.status(200).json({
            success: true,
            message: decision === "approve"
                ? "Claim approved successfully"
                : "Claim rejected successfully",
            donation: updatedDonation
        });

    } catch (error) {
        console.error("Claim decision error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to process claim decision"
        });
    }
};


exports.confirmPickup = async (req, res) => {
    try {
        const donation = await Donation.findOneAndUpdate(
            {
                _id: req.params.id,
                claimedBy: req.user.id,
                status: "Claimed",
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    status: "Picked up",
                    pickedUpAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!donation) {
            return res.status(409).json({
                success: false,
                message: "Donation cannot be marked as picked up"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Food pickup confirmed successfully",
            donation
        });

    } catch (error) {
        console.error("Pickup error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to confirm pickup"
        });
    }
};


exports.cancelDonation = async (req, res) => {
    try {
        const donation = await Donation.findOneAndUpdate(
            {
                _id: req.params.id,
                donor: req.user.id,
                status: { $in: ["Available", "Claim Requested"] }
            },
            {
                $set: {
                    status: "Cancelled",
                    claimedBy: null,
                    claimRequestedAt: null
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!donation) {
            return res.status(409).json({
                success: false,
                message: "Donation cannot be cancelled"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Donation cancelled successfully",
            donation
        });
    } catch (error) {
        console.error("Cancel donation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to cancel donation"
        });
    }
};


exports.getClaimHistory = async (req, res) => {
    try {
        const donations = await Donation.find({
            claimedBy: req.user.id,
            status: {
                $in: [
                    "Claim Requested",
                    "Claimed",
                    "Picked up"
                ]
            }
        })
            .populate("donor", "name email phone")
            .sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            count: donations.length,
            donations
        });

    } catch (error) {
        console.error("Claim history error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch claim history"
        });
    }
};
