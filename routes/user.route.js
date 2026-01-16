const express = require("express");
const router = express.Router();

const controller = require("../controllers/user.controller");

router.post("/", controller.getUser);
router.patch("/update-theme", controller.updateTheme);


module.exports = router;