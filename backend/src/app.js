const express = require('express');
const path = require('path');
const cors = require('cors');

const apiRoutes = require('./routes/apiRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', apiRoutes);

// serve static frontend
app.use(express.static(path.join(__dirname, '../public')));

// fallback to index.html for SPA (skip API routes)
app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

module.exports = app;