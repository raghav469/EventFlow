const express = require('express');
const crypto = require('crypto');
const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { sendRegistrationEmail } = require('../utils/email');

const router = express.Router();

function validateDynamicResponses(formFields, responses) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[+\d\s()-]{7,20}$/;

  for (const field of formFields) {
    const val = responses?.[field.id];
    const isEmpty =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim() === '') ||
      (Array.isArray(val) && val.length === 0);

    if (field.required && isEmpty) {
      return `${field.label} is required`;
    }
    if (!isEmpty) {
      if (field.type === 'email' && !emailRegex.test(String(val).trim())) {
        return `${field.label} must be a valid email address`;
      }
      if (field.type === 'phone' && !phoneRegex.test(String(val).trim())) {
        return `${field.label} must be a valid phone number`;
      }
      if (field.type === 'number' && Number.isNaN(Number(val))) {
        return `${field.label} must be a valid number`;
      }
    }
  }
  return null;
}

router.post('/events/:slug/register', async (req, res, next) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug.toLowerCase() });
    if (!event || event.status !== 'published') {
      return res.status(400).json({ message: 'Registrations are not open for this event' });
    }

    const now = new Date();
    if (event.registrationStart && now < new Date(event.registrationStart)) {
      return res.status(400).json({ message: 'Registration has not started yet' });
    }
    if (event.registrationEnd && now > new Date(event.registrationEnd)) {
      return res.status(400).json({ message: 'Registration deadline has passed' });
    }

    const currentTotal = await Registration.countDocuments({ eventId: event._id });
    if (event.maxCapacity && currentTotal >= event.maxCapacity) {
      return res.status(400).json({ message: 'Event has reached maximum capacity' });
    }

    const { ticketCategoryId, responses } = req.body;
    if (!ticketCategoryId) {
      return res.status(400).json({ message: 'Please select a ticket category' });
    }

    const validationError = validateDynamicResponses(event.formFields || [], responses || {});
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    // Atomically reserve 1 seat in the chosen ticket category
    const reservedTicket = await TicketCategory.findOneAndUpdate(
      {
        _id: ticketCategoryId,
        eventId: event._id,
        $expr: { $lt: ['$registeredCount', '$quantity'] },
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reservedTicket) {
      return res.status(400).json({ message: 'Selected ticket category is sold out or invalid' });
    }

    // Extract common participant fields for fast dashboard search
    const findFieldVal = (predicate) => {
      const f = event.formFields.find(predicate);
      return f ? String(responses?.[f.id] || '').trim() : '';
    };

    const participantName =
      findFieldVal((f) => f.id === 'full_name' || /name/i.test(f.label)) || 'Participant';
    const participantEmail = findFieldVal((f) => f.type === 'email' || /email/i.test(f.label));
    const participantPhone = findFieldVal((f) => f.type === 'phone' || /phone/i.test(f.label));

    const registrationCode = `EVT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const registration = await Registration.create({
      registrationCode,
      eventId: event._id,
      organizationId: event.organizationId,
      ticketCategoryId: reservedTicket._id,
      ticketCategoryName: reservedTicket.name,
      participantName,
      participantEmail,
      participantPhone,
      responses: responses || {},
    });

    if (participantEmail) {
      sendRegistrationEmail({
        to: participantEmail,
        participantName,
        eventTitle: event.title,
        eventDate: new Date(event.date).toLocaleDateString(),
        eventTime: `${event.startTime} - ${event.endTime}`,
        venue: event.venue,
        ticketCategoryName: reservedTicket.name,
        registrationCode,
      }).catch((err) => console.error('Email send failed:', err.message));
    }

    res.status(201).json({
      registration: {
        registrationCode: registration.registrationCode,
        ticketCategoryName: registration.ticketCategoryName,
        participantName: registration.participantName,
        participantEmail: registration.participantEmail,
        createdAt: registration.createdAt,
      },
      event: {
        title: event.title,
        slug: event.slug,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        venue: event.venue,
        mode: event.mode,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
