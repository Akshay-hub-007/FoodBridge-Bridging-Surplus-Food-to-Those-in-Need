
const express = require("express");

const router = express.Router();

const {
  register,
  login,
  updateLocation
} = require("../controller/authController");
const protect = require("../middleware/auth");

router.post("/register", register);
router.post("/login", login);
router.patch("/location", protect, updateLocation);

module.exports = router;
