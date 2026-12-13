const bookingService = require('../services/bookingService');

/**
 * Handle POST /api/events/:id/book
 */
async function bookEvent(req, res, next) {
  try {
    const tickets = req.body?.tickets;
    const booking = await bookingService.bookEventTickets(
      req.params.id,
      req.user.id,
      tickets
    );
    return res.status(201).json({ booking });
  } catch (err) {
    return next(err);
  }
}

/**
 * Handle GET /api/bookings/me
 */
async function getMyBookings(req, res, next) {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    return res.status(200).json({ bookings });
  } catch (err) {
    return next(err);
  }
}

/**
 * Handle POST /api/bookings/:id/cancel
 */
async function cancelBooking(req, res, next) {
  try {
    const booking = await bookingService.cancelBooking(req.params.id, req.user.id);
    return res.status(200).json({ booking });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookEvent,
  getMyBookings,
  cancelBooking,
};
