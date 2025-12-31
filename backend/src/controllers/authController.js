const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const users = require('../data/users');
const tokens = require('../data/tokens');
const transactions = require('../data/transactions');
const config = require('../config/jwt');

const accessToken = (payload) =>
    jwt.sign(payload, config.accessSecret, { expiresIn: config.accessExpire });

const refreshToken = (payload) =>
    jwt.sign(payload, config.refreshSecret, { expiresIn: config.refreshExpire });

exports.register = async(req, res) => {
    const { username, password, role, adminCode } = req.body;
    if (!username || !password)
        return res.status(400).json({ message: 'Username dan password diperlukan' });

    const exists = users.find(u => u.username === username);
    if (exists) return res.status(400).json({ message: 'Username sudah terdaftar' });

    let assignedRole = 'user';
    if (role === 'admin') {
        // require admin code to create admin
        if (!adminCode || adminCode !== process.env.ADMIN_CODE)
            return res.status(403).json({ message: 'Admin code tidak valid' });
        assignedRole = 'admin';
    }

    const hashed = await bcrypt.hash(password, 10);

    users.push({
        id: Date.now(),
        username,
        password: hashed,
        saldo: 150000,
        refreshToken: null,
        role: assignedRole
    });

    res.json({ message: 'Register berhasil' });
};

exports.login = async(req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);

    if (!user || !(await bcrypt.compare(password, user.password)))
        return res.status(401).json({ message: 'Username atau password salah' });

    const payload = { id: user.id, username: user.username, role: user.role || 'user' };
    const at = accessToken(payload);
    const rt = refreshToken(payload);

    user.refreshToken = rt;

    res.json({ accessToken: at, refreshToken: rt });
};

exports.refresh = (req, res) => {
    const { refreshToken: sentToken } = req.body;
    if (!sentToken) return res.status(400).json({ message: 'refreshToken diperlukan' });

    const user = users.find(u => u.refreshToken === sentToken);
    if (!user) return res.status(403).json({ message: 'Refresh token tidak valid' });

    jwt.verify(sentToken, config.refreshSecret, (err, decoded) => {
        if (err) return res.status(403).json({ message: 'Refresh token tidak valid' });
        const at = accessToken({ id: decoded.id, username: decoded.username, role: decoded.role });
        res.json({ accessToken: at });
    });
};

exports.profile = (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json({ username: user.username, saldo: user.saldo, role: user.role || 'user' });
};

exports.getTokens = (req, res) => {
    res.json(tokens);
};

// Admin-only: list users (omit password, refreshToken)
exports.adminGetUsers = (req, res) => {
    if (!req.user || req.user.role !== 'admin')
        return res.status(403).json({ message: 'Akses ditolak' });

    const list = users.map(u => ({ id: u.id, username: u.username, saldo: u.saldo, role: u.role || 'user' }));
    res.json(list);
};

// Admin-only: list transactions
exports.adminGetTransactions = (req, res) => {
    if (!req.user || req.user.role !== 'admin')
        return res.status(403).json({ message: 'Akses ditolak' });

    res.json(transactions);
};

// Admin-only: top up user saldo
exports.adminTopUp = (req, res) => {
    if (!req.user || req.user.role !== 'admin')
        return res.status(403).json({ message: 'Akses ditolak' });

    const { userId, amount } = req.body;
    const u = users.find(x => x.id === Number(userId));
    if (!u) return res.status(400).json({ message: 'User tidak ditemukan' });
    const amt = Number(amount);
    if (!amt || amt <= 0) return res.status(400).json({ message: 'Jumlah tidak valid' });
    u.saldo += amt;
    res.json({ message: 'Top up berhasil', id: u.id, saldo: u.saldo });
};

exports.buyToken = (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    const tokenId = Number(req.body.tokenId);
    const token = tokens.find(t => t.id === tokenId);

    if (!token) return res.status(400).json({ message: 'Token tidak ditemukan' });
    if (user.saldo < token.harga)
        return res.status(400).json({ message: 'Saldo tidak cukup' });

    user.saldo -= token.harga;

    const kode = Math.random().toString().slice(2, 14);
    transactions.push({
        userId: user.id,
        nominal: token.nominal,
        kode,
        harga: token.harga,
        at: Date.now()
    });

    res.json({ message: 'Pembelian berhasil', kode, saldo: user.saldo });
};

exports.logout = (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });
    user.refreshToken = null;
    res.json({ message: 'Logout berhasil' });
};