const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/me', bookingController.getMyBookings);
router.post('/:id/cancel', bookingController.cancelBooking);

module.exports = router;
