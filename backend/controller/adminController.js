
const User = require("../model/User");
const Donation = require("../model/Donation");
const mongoose = require("mongoose");


exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users"
    });
  }
};

exports.getPendingNGOs = async (req, res) => {
  try {
    const ngos = await User.find({
      role: "ngo",
      verified: false
    })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: ngos.length,
      ngos
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending NGOs"
    });
  }
};


exports.verifyNGO = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid NGO ID"
      });
    }

    const ngo = await User.findOneAndUpdate(
      {
        _id: id,
        role: "ngo",
        verified: false
      },
      {
        $set: {
          verified: true,
          verificationStatus: "approved"
        }
      },
      {
        new: true
      }
    ).select("-password");

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "Pending NGO not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "NGO verified successfully",
      ngo
    });

  } catch (error) {
    console.error("NGO verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify NGO"
    });
  }
};



exports.rejectNGO = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid NGO ID"
      });
    }

    const ngo = await User.findOneAndUpdate(
      {
        _id: id,
        role: "ngo",
        verified: false,
        verificationStatus: {
          $ne: "rejected"
        }
      },
      {
        $set: {
          verified: false,
          verificationStatus: "rejected",
          rejectionReason: reason || "Verification rejected"
        }
      },
      {
        new: true
      }
    ).select("-password");

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "Pending NGO not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "NGO rejected successfully",
      ngo
    });

  } catch (error) {
    console.error("NGO rejection error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject NGO"
    });
  }
};


exports.getAllDonations = async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate("donor", "name email")
      .populate("claimedBy", "name email")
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


exports.getStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalDonors,
      totalNGOs,
      verifiedNGOs,
      pendingNGOs,
      totalDonations,
      donationStats,
      mealsSaved
    ] = await Promise.all([

      User.countDocuments(),

      User.countDocuments({
        role: "donor"
      }),

      User.countDocuments({
        role: "ngo"
      }),

      User.countDocuments({
        role: "ngo",
        verified: true
      }),

      User.countDocuments({
        role: "ngo",
        verified: false,
        verificationStatus: "pending"
      }),

      Donation.countDocuments(),

      Donation.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),

      Donation.aggregate([
        {
          $match: {
            status: "Picked up"
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$quantity" }
          }
        }
      ])
    ]);

    const statusCounts = {
      Available: 0,
      "Claim Requested": 0,
      Claimed: 0,
      "Picked up": 0,
      Expired: 0,
      Cancelled: 0
    };

    donationStats.forEach((item) => {
      statusCounts[item._id] = item.count;
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalDonors,
        totalNGOs,
        verifiedNGOs,
        pendingNGOs,
        totalDonations,
        donationStatuses: statusCounts,
        mealsSaved: mealsSaved[0]?.total || 0
      }
    });

  } catch (error) {
    console.error("Admin stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch statistics"
    });
  }
};


exports.getTopDonors = async (req, res) => {
  try {
    const topDonors = await Donation.aggregate([
      {
        $match: {
          status: "Picked up"
        }
      },
      {
        $group: {
          _id: "$donor",
          totalDonations: { $sum: 1 },
          totalMeals: { $sum: "$quantity" }
        }
      },
      {
        $sort: {
          totalMeals: -1
        }
      },
      {
        $limit: 10
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "donor"
        }
      },
      {
        $unwind: "$donor"
      },
      {
        $project: {
          _id: 0,
          donorId: "$donor._id",
          name: "$donor.name",
          email: "$donor.email",
          totalDonations: 1,
          totalMeals: 1
        }
      }
    ]);

    return res.status(200).json({
      success: true,
      count: topDonors.length,
      topDonors
    });

  } catch (error) {
    console.error("Top donors error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch top donors"
    });
  }
};
