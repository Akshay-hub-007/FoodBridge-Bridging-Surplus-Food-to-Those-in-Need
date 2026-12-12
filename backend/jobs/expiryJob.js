
const cron = require("node-cron");
const Donation = require("../model/Donation");

const startExpiryJob = () => {

  // Run every minute
  cron.schedule("* * * * *", async () => {
    try {
      const result = await Donation.updateMany(
        {
          expiresAt: { $lte: new Date() },
          status: {
            $in: [
              "Available",
              "Claim Requested",
              "Claimed"
            ]
          }
        },
        {
          $set: {
            status: "Expired"
          }
        }
      );

      if (result.modifiedCount > 0) {
        console.log(
          `${result.modifiedCount} donations expired`
        );
      }

    } catch (error) {
      console.error("Expiry job error:", error);
    }
  });

  console.log("Donation expiry cron job started");
};

module.exports = startExpiryJob;
