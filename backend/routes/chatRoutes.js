const express = require('express');
const router = express.Router();
const { getChatResponse } = require('../controllers/chatController');

// POST /api/chat
router.post('/', require('../bahirji/router').limit, getChatResponse);

module.exports = router;
