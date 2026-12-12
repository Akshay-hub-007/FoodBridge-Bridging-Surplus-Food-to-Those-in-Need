const { body, validationResult } = require("express-validator");

const validateDonation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 100 }),

  body("quantity")
    .isInt({ min: 1 })
    .withMessage("Quantity must be a positive integer"),

  body("foodType")
    .isIn(["veg", "non-veg"])
    .withMessage("Invalid food type"),

  body("expiresAt")
    .isISO8601()
    .withMessage("Invalid expiry date")
    .custom(value => {
      if (new Date(value) <= new Date()) {
        throw new Error("Expiry must be in the future");
      }
      return true;
    }),

  body("longitude")
    .isFloat({ min: -180, max: 180 }),

  body("latitude")
    .isFloat({ min: -90, max: 90 }),

  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    next();
  }
];

module.exports = { validateDonation };