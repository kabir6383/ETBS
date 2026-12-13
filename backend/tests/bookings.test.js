process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';

const os = require('os');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');

describe('Booking & Seat Management Integration Tests', () => {
  let mongoServer;
  let adminToken;
  let userToken;
  let otherUserToken;
  let regularUser;

  const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '7.0.14' },
    });
    const uri = mongoServer.getUri();
    await mongoose.connect(uri, { runtimeAdapters: { os } });
  }, 60000);

  beforeEach(async () => {
    await User.deleteMany({});
    await Event.deleteMany({});
    await Booking.deleteMany({});

    await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'AdminPassword123!',
      role: 'admin',
    });

    regularUser = await User.create({
      name: 'Alice Booker',
      email: 'alice@example.com',
      password: 'AlicePassword123!',
      role: 'user',
    });

    await User.create({
      name: 'Bob Other',
      email: 'bob@example.com',
      password: 'BobPassword123!',
      role: 'user',
    });

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPassword123!' })
      .expect(200);
    adminToken = adminRes.body.token;

    const aliceRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'AlicePassword123!' })
      .expect(200);
    userToken = aliceRes.body.token;

    const bobRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'BobPassword123!' })
      .expect(200);
    otherUserToken = bobRes.body.token;
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('Auth & Admin Guards', () => {
    it('should return 401 when unauthenticated', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await request(app).post(`/api/events/${fakeId}/book`).send({ tickets: 1 }).expect(401);
      await request(app).post(`/api/events/${fakeId}/add-seats`).send({ seats: 10 }).expect(401);
      await request(app).get('/api/bookings/me').expect(401);
      await request(app).post(`/api/bookings/${fakeId}/cancel`).expect(401);
    });

    it('should return 403 when non-admin calls add-seats', async () => {
      const event = await Event.create({
        eventCode: 'SEAT-GUARD',
        name: 'Guard Event',
        venue: 'Hall A',
        category: 'concert',
        dateTime: daysFromNow(5),
        ticketPrice: 500,
        seatsAvailable: 20,
      });

      await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 })
        .expect(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('should allow admin to add seats and increment seatsAvailable', async () => {
      const event = await Event.create({
        eventCode: 'SEAT-100',
        name: 'Tech Expo',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: daysFromNow(10),
        ticketPrice: 1200,
        seatsAvailable: 30,
      });

      const res = await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 })
        .expect(200);

      expect(res.body.event.seatsAvailable).toBe(80);
      const refreshed = await Event.findById(event._id);
      expect(refreshed.seatsAvailable).toBe(80);
    });

    it('should reject invalid seat counts (0, negative, or float) with 400', async () => {
      const event = await Event.create({
        eventCode: 'SEAT-BAD',
        name: 'Bad Seat Input Event',
        venue: 'Hall B',
        category: 'sports',
        dateTime: daysFromNow(10),
        ticketPrice: 400,
        seatsAvailable: 25,
      });

      for (const badSeats of [0, -10, 5.5, 'ten']) {
        await request(app)
          .post(`/api/events/${event._id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats })
          .expect(400);
      }

      const unchanged = await Event.findById(event._id);
      expect(unchanged.seatsAvailable).toBe(25);
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('should book tickets, store booking record with price snapshot, and decrement seatsAvailable', async () => {
      const event = await Event.create({
        eventCode: 'BOOK-101',
        name: 'Live Symphony',
        venue: 'Grand Opera House',
        category: 'concert',
        dateTime: daysFromNow(12),
        ticketPrice: 750,
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 })
        .expect(201);

      expect(res.body.booking).toBeDefined();
      expect(res.body.booking.tickets).toBe(3);
      expect(res.body.booking.totalPrice).toBe(2250);
      expect(res.body.booking.status).toBe('confirmed');
      expect(res.body.booking.bookedAt || res.body.booking.createdAt).toBeDefined();

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT change historical booking totalPrice
      await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 1000 })
        .expect(200);

      const savedBooking = await Booking.findById(res.body.booking._id);
      expect(savedBooking.totalPrice).toBe(2250);
    });

    it('should reject invalid ticket counts (0, negative, float, non-numeric) without modifying seatsAvailable', async () => {
      const event = await Event.create({
        eventCode: 'BOOK-VAL',
        name: 'Validation Show',
        venue: 'City Hall',
        category: 'theatre',
        dateTime: daysFromNow(8),
        ticketPrice: 500,
        seatsAvailable: 15,
      });

      for (const badTickets of [0, -2, 1.5, 'two', null]) {
        const res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets })
          .expect(400);

        expect(res.body.message).toBeDefined();
      }

      const unchanged = await Event.findById(event._id);
      expect(unchanged.seatsAvailable).toBe(15);
    });

    it('should reject booking more tickets than seatsAvailable without modifying seats', async () => {
      const event = await Event.create({
        eventCode: 'BOOK-OVER',
        name: 'Limited Seats Event',
        venue: 'Club Stage',
        category: 'concert',
        dateTime: daysFromNow(4),
        ticketPrice: 900,
        seatsAvailable: 2,
      });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 })
        .expect(400);

      expect(res.body.message).toMatch(/seats|available|enough/i);
      const unchanged = await Event.findById(event._id);
      expect(unchanged.seatsAvailable).toBe(2);
    });

    it('should reject booking a past event without modifying seats', async () => {
      const pastEvent = await Event.create({
        eventCode: 'BOOK-PAST',
        name: 'Yesterday Show',
        venue: 'Old Theatre',
        category: 'theatre',
        dateTime: daysFromNow(-1),
        ticketPrice: 300,
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 })
        .expect(400);

      expect(res.body.message).toMatch(/past|started|ended/i);
      const unchanged = await Event.findById(pastEvent._id);
      expect(unchanged.seatsAvailable).toBe(10);
    });

    it('should handle concurrent bookings atomically without overselling seats', async () => {
      const event = await Event.create({
        eventCode: 'BOOK-RACE',
        name: 'High Demand Match',
        venue: 'Main Stadium',
        category: 'sports',
        dateTime: daysFromNow(6),
        ticketPrice: 1000,
        seatsAvailable: 4,
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 400]);

      const updated = await Event.findById(event._id);
      expect(updated.seatsAvailable).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('should return only the logged-in user bookings with populated event details', async () => {
      const event = await Event.create({
        eventCode: 'ME-101',
        name: 'Developer Summit',
        venue: 'Tech Park',
        category: 'conference',
        dateTime: daysFromNow(15),
        ticketPrice: 1500,
        seatsAvailable: 100,
      });

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 4 })
        .expect(201);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(Array.isArray(res.body.bookings)).toBe(true);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0].tickets).toBe(2);
      expect(res.body.bookings[0].totalPrice).toBe(3000);
      expect(res.body.bookings[0].event.eventCode).toBe('ME-101');
      expect(res.body.bookings[0].event.name).toBe('Developer Summit');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('should cancel owner confirmed future booking, restore seats, and reject double cancellation', async () => {
      const event = await Event.create({
        eventCode: 'CANC-101',
        name: 'Cancellable Concert',
        venue: 'Arena One',
        category: 'concert',
        dateTime: daysFromNow(9),
        ticketPrice: 800,
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 })
        .expect(201);

      const bookingId = bookRes.body.booking._id;
      expect((await Event.findById(event._id)).seatsAvailable).toBe(6);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect((await Event.findById(event._id)).seatsAvailable).toBe(10);

      // Cannot cancel twice
      await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      // Seats must NOT be double-restored
      expect((await Event.findById(event._id)).seatsAvailable).toBe(10);
    });

    it('should forbid another user from cancelling someone else booking with 403', async () => {
      const event = await Event.create({
        eventCode: 'CANC-403',
        name: 'Owner Only Event',
        venue: 'Main Hall',
        category: 'theatre',
        dateTime: daysFromNow(7),
        ticketPrice: 600,
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);

      await request(app)
        .post(`/api/bookings/${bookRes.body.booking._id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(403);

      const booking = await Booking.findById(bookRes.body.booking._id);
      expect(booking.status).toBe('confirmed');
      expect((await Event.findById(event._id)).seatsAvailable).toBe(8);
    });

    it('should reject cancelling a booking after the event has already started', async () => {
      const event = await Event.create({
        eventCode: 'CANC-PAST',
        name: 'Already Started Event',
        venue: 'Arena Two',
        category: 'sports',
        dateTime: daysFromNow(-1),
        ticketPrice: 400,
        seatsAvailable: 10,
      });

      const pastBooking = await Booking.create({
        user: regularUser._id,
        event: event._id,
        tickets: 2,
        totalPrice: 800,
        status: 'confirmed',
      });

      const res = await request(app)
        .post(`/api/bookings/${pastBooking._id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);

      expect(res.body.message).toMatch(/past|started|before/i);
      const stillConfirmed = await Booking.findById(pastBooking._id);
      expect(stillConfirmed.status).toBe('confirmed');
    });
  });
});
