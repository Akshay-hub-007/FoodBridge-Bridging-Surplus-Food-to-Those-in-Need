
const express = require("express");

const router = express.Router();

const protect = require("../middleware/auth");
const authorize = require("../middleware/role");
const upload = require("../middleware/upload");
const verifyNGO = require("../middleware/verifyNGO");
const { validateDonation } = require("../middleware/validators");
const {
  createDonation,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation,
  getNearbyDonations,
  claimDonation,
  decideClaim,
  confirmPickup,
  cancelDonation,
  getClaimHistory
} = require("../controller/donationController");
// All routes require authentication
router.use(protect);


router.post(
  "/",
  authorize("donor"),
  upload.single("image"),
  validateDonation,
  createDonation
);
// Only donors can manage their donations
router.post(
  "/",
  authorize("donor"),
  upload.single("image"),
  createDonation
);

router.get(
  "/my",
  authorize("donor"),
  getMyDonations
);

router.get(
  "/nearby",
  authorize("ngo"),
  verifyNGO,
  getNearbyDonations
);

router.get(
  "/claims/history",
  authorize("ngo"),
  verifyNGO,
  getClaimHistory
);

router.get(
  "/:id",
  getDonationById
);

router.put(
  "/:id",
  authorize("donor"),
  upload.single("image"),
  updateDonation
);

router.delete(
  "/:id",
  authorize("donor"),
  deleteDonation
);


// NGO requests a donation
router.patch(
  "/:id/claim",
  authorize("ngo"),
  verifyNGO,
  claimDonation
);

// Donor approves or rejects a claim
router.patch(
  "/:id/claim/decision",
  authorize("donor"),
  decideClaim
);

// NGO confirms pickup
router.patch(
  "/:id/pickup",
  authorize("ngo"),
  verifyNGO,
  confirmPickup
);

// Donor cancels donation
router.patch(
  "/:id/cancel",
  authorize("donor"),
  cancelDonation
);

// NGO claim history
module.exports = router;
