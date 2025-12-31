const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const verify = require('../middlewares/verifyToken');

router.post('/register', auth.register);
router.post('/login', auth.login);
router.post('/refresh', auth.refresh);
router.post('/logout', verify, auth.logout);

router.get('/profile', verify, auth.profile);
router.get('/tokens', verify, auth.getTokens);
router.post('/buy', verify, auth.buyToken);
// admin routes
router.get('/admin/users', verify, auth.adminGetUsers);
router.get('/admin/transactions', verify, auth.adminGetTransactions);
router.post('/admin/topup', verify, auth.adminTopUp);

module.exports = router;