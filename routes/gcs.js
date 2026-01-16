// backend/routes/gcs.js
const express = require('express');


const router = express.Router();

const controller = require('../controllers/gcs.controller');

router.get("/signed-url", controller.gcs);

module.exports = router;
