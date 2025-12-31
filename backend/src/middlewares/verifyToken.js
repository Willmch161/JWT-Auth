const jwt = require('jsonwebtoken');
const config = require('../config/jwt');

module.exports = (req, res, next) => {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'Authorization header missing' });

    const parts = auth.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer')
        return res.status(401).json({ message: 'Authorization format Bearer <token>' });

    const token = parts[1];

    jwt.verify(token, config.accessSecret, (err, user) => {
        if (err) return res.status(403).json({ message: 'Token tidak valid' });
        req.user = user;
        next();
    });
};