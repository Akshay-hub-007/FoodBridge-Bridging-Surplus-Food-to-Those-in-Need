const Donation = require("../model/Donation");
const User = require("../model/User");

exports.getPublicStats = async (req, res) => {
  try {
    const [
      mealsShared,
      totalDonors,
      partnerNGOs,
      availableDonations
    ] = await Promise.all([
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
      ]),
      User.countDocuments({ role: "donor" }),
      User.countDocuments({
        role: "ngo",
        verified: true
      }),
      Donation.countDocuments({
        status: "Available",
        expiresAt: { $gt: new Date() }
      })
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        mealsShared: mealsShared[0]?.total || 0,
        totalDonors,
        partnerNGOs,
        availableDonations
      }
    });
  } catch (error) {
    console.error("Public stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch statistics"
    });
  }
};
