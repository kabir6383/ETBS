const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { HttpError } = require('./authService');

/**
 * Validate that a value is a positive whole integer.
 * @param {unknown} value
 * @param {string} label
 * @returns {number}
 */
function assertPositiveInteger(value, label) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new HttpError(400, `${label} must be a whole number of at least 1`);
  }
  return value;
}

/**
 * Book tickets for an upcoming event atomically so concurrent bookings never oversell.
 * @param {string} eventId
 * @param {string} userId
 * @param {number} tickets
 */
async function bookEventTickets(eventId, userId, tickets) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const validTickets = assertPositiveInteger(tickets, 'Ticket count');
  const now = new Date();

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: now },
      seatsAvailable: { $gte: validTickets },
    },
    { $inc: { seatsAvailable: -validTickets } },
    { returnDocument: 'after' }
  );

  if (!updatedEvent) {
    const existing = await Event.findById(eventId);
    if (!existing) {
      throw new HttpError(404, 'Event not found');
    }
    if (new Date(existing.dateTime) <= now) {
      throw new HttpError(400, 'Cannot book tickets for a past event');
    }
    throw new HttpError(
      400,
      `Not enough seats available (${existing.seatsAvailable} seats left)`
    );
  }

  const totalPrice = updatedEvent.ticketPrice * validTickets;

  try {
    const booking = await Booking.create({
      user: userId,
      event: updatedEvent._id,
      tickets: validTickets,
      totalPrice,
      bookedAt: now,
      status: 'confirmed',
    });
    return booking;
  } catch (err) {
    // Compensate seat decrement if booking persistence fails unexpectedly
    await Event.findByIdAndUpdate(updatedEvent._id, {
      $inc: { seatsAvailable: validTickets },
    });
    throw err;
  }
}

/**
 * Fetch all bookings belonging to the authenticated user with event details.
 * @param {string} userId
 */
async function getUserBookings(userId) {
  return Booking.find({ user: userId })
    .populate('event')
    .sort({ bookedAt: -1, createdAt: -1 });
}

/**
 * Cancel a confirmed future booking owned by userId and restore tickets atomically.
 * @param {string} bookingId
 * @param {string} userId
 */
async function cancelBooking(bookingId, userId) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new HttpError(400, 'Invalid booking ID');
  }

  const booking = await Booking.findById(bookingId).populate('event');
  if (!booking) {
    throw new HttpError(404, 'Booking not found');
  }

  if (booking.user.toString() !== String(userId)) {
    throw new HttpError(403, 'Forbidden: you can only cancel your own bookings');
  }

  if (booking.status === 'cancelled') {
    throw new HttpError(400, 'Booking has already been cancelled');
  }

  if (!booking.event || new Date(booking.event.dateTime) <= new Date()) {
    throw new HttpError(400, 'Cannot cancel booking after the event has started');
  }

  // Atomic status transition ensures concurrent cancel requests cannot double-restore seats
  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    { status: 'cancelled' },
    { returnDocument: 'after' }
  ).populate('event');

  if (!cancelled) {
    throw new HttpError(400, 'Booking has already been cancelled');
  }

  await Event.findByIdAndUpdate(booking.event._id, {
    $inc: { seatsAvailable: booking.tickets },
  });

  return cancelled;
}

module.exports = {
  bookEventTickets,
  getUserBookings,
  cancelBooking,
};
