
const express = require("express");

const router = express.Router();

const protect = require("../middleware/auth");
const authorize = require("../middleware/role");

const {
  getAllUsers,
  getPendingNGOs,
  verifyNGO,
  rejectNGO,
  getAllDonations,
  getStats,
  getTopDonors
} = require("../controller/adminController");

// All admin routes require authentication
// and admin role
router.use(protect);
router.use(authorize("admin"));

// Users
router.get("/users", getAllUsers);

// NGO verification
router.get("/ngos/pending", getPendingNGOs);
router.patch("/ngos/:id/verify", verifyNGO);
router.patch("/ngos/:id/reject", rejectNGO);

// Donations
router.get("/donations", getAllDonations);

// Statistics
router.get("/stats", getStats);
router.get("/top-donors", getTopDonors);

module.exports = router;
