require('dotenv').config(); 

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();
const route = require("./routes/index.route");
const bodyParser = require('body-parser');
const database = require("./config/database");
const cookieParser = require("cookie-parser");
// const contentRoutes = require('./routes/content');
// const vbeeRoutes = require('./routes/vbee.route');
const path = require('path');
database.connect();

app.use(cors({
  origin: 'http://localhost:3000', // Không dùng '*', phải chỉ rõ domain
  credentials: true                // Cho phép gửi cookie/authorization header
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Configure body parsing middleware
app.use(express.json());
// app.use('/api/content', contentRoutes);
// app.use('/api/vbee', vbeeRoutes);
// Thêm vào server/index.js
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Increase the limit for JSON and URL-encoded data
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());
route(app);


app.listen(5000, () => console.log('Server running on port 5000'));
