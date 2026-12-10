const express = require('express');
const Event = require('../models/Event');
const Organization = require('../models/Organization');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');

const router = express.Router();

router.get('/events', async (_req, res, next) => {
  try {
    const events = await Event.find({ status: 'published' })
      .sort({ date: 1 })
      .select('slug title category date startTime endTime mode venue bannerUrl logoUrl organizationId')
      .populate('organizationId', 'name logoUrl');
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:slug', async (req, res, next) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug.toLowerCase() });
    if (!event || event.status === 'draft' || event.status === 'cancelled') {
      return res.status(404).json({ message: 'Event not found or not published' });
    }

    const organization = await Organization.findById(event.organizationId).select(
      'name email phone logoUrl description isActive'
    );
    if (!organization || !organization.isActive) {
      return res.status(404).json({ message: 'Event unavailable' });
    }

    const tickets = await TicketCategory.find({ eventId: event._id }).sort({ createdAt: 1 });
    const totalRegistered = await Registration.countDocuments({ eventId: event._id });
    const eventSeatsRemaining = Math.max(0, (event.maxCapacity || 0) - totalRegistered);

    const now = new Date();
    const beforeStart = event.registrationStart && now < new Date(event.registrationStart);
    const afterEnd = event.registrationEnd && now > new Date(event.registrationEnd);

    res.json({
      event,
      organization,
      tickets: tickets.map((t) => ({
        _id: t._id,
        name: t.name,
        description: t.description,
        quantity: t.quantity,
        registeredCount: t.registeredCount,
        remaining: Math.max(0, t.quantity - t.registeredCount),
      })),
      registrationStatus: {
        isOpen:
          event.status === 'published' &&
          !beforeStart &&
          !afterEnd &&
          eventSeatsRemaining > 0,
        reason:
          event.status === 'closed'
            ? 'Registrations are closed by the organizer'
            : beforeStart
              ? 'Registration has not started yet'
              : afterEnd
                ? 'Registration deadline has passed'
                : eventSeatsRemaining <= 0
                  ? 'Event has reached maximum capacity'
                  : 'Open',
        eventSeatsRemaining,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
