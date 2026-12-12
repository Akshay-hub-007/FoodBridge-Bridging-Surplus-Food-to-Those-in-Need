const express = require("express");

const router = express.Router();

const { getPublicStats } = require("../controller/publicController");

router.get("/stats", getPublicStats);

module.exports = router;
