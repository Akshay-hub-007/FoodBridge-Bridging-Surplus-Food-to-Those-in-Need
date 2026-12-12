
const User = require("../model/User");

const verifyNGO = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select("role verified");

    if (!user || user.role !== "ngo") {
      return res.status(403).json({
        success: false,
        message: "Only NGOs can access this resource"
      });
    }

    if (!user.verified) {
      return res.status(403).json({
        success: false,
        message: "Your NGO account is awaiting verification"
      });
    }

    next();

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Verification failed"
    });
  }
};

module.exports = verifyNGO;
