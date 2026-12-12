
const User = require("../model/User");
const { getIO } = require("../socket");

const notifyNearbyNGOs = async (donation) => {
  try {
    const [longitude, latitude] =
      donation.location.coordinates;

    // Find verified NGOs within 5 km
    const nearbyNGOs = await User.find({
      role: "ngo",
      verified: true,
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [longitude, latitude]
          },
          $maxDistance: 5000
        }
      }
    }).select("_id");

    const io = getIO();

    // Notify each nearby NGO
    nearbyNGOs.forEach((ngo) => {
      io.to(`user:${ngo._id}`).emit(
        "new-donation",
        {
          message: "New food donation available near you!",
          donation: {
            id: donation._id,
            title: donation.title,
            quantity: donation.quantity,
            foodType: donation.foodType,
            image: donation.image,
            expiresAt: donation.expiresAt,
            location: donation.location
          }
        }
      );
    });

    console.log(
      `Notified ${nearbyNGOs.length} nearby NGOs`
    );

  } catch (error) {
    console.error("Notification error:", error);
  }
};

module.exports = notifyNearbyNGOs;
