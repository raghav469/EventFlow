const express = require('express');
const { z } = require('zod');
const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { requireOrgAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { generateUniqueSlug } = require('../utils/slugify');

const router = express.Router();
router.use(requireOrgAuth);

const createEventSchema = z.object({
  title: z.string().min(3, 'Event name must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.string().min(2, 'Category is required'),
  date: z.string().min(1, 'Event date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  mode: z.enum(['online', 'offline']).default('offline'),
  venue: z.string().min(2, 'Venue or meeting link is required'),
  organizerDetails: z.string().optional().default(''),
  contactInfo: z.string().optional().default(''),
  maxCapacity: z.coerce.number().int().min(1).optional().default(500),
});

async function getOwnedEvent(eventId, orgId) {
  const event = await Event.findById(eventId);
  if (!event) return { error: { status: 404, message: 'Event not found' } };
  if (event.organizationId.toString() !== orgId) {
    return { error: { status: 403, message: 'Access denied: you do not own this event' } };
  }
  return { event };
}

router.get('/dashboard', async (req, res, next) => {
  try {
    const events = await Event.find({ organizationId: req.orgId }).sort({ date: 1 });
    const eventIds = events.map((e) => e._id);
    const totalRegistrations = await Registration.countDocuments({ organizationId: req.orgId });

    const regCountsAgg = await Registration.aggregate([
      { $match: { eventId: { $in: eventIds } } },
      { $group: { _id: '$eventId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(regCountsAgg.map((r) => [r._id.toString(), r.count]));

    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const enriched = events.map((e) => ({
      ...e.toObject(),
      registrationCount: countMap.get(e._id.toString()) || 0,
    }));

    const upcomingEvents = enriched.filter((e) => new Date(e.date) >= now);
    const pastEvents = enriched.filter((e) => new Date(e.date) < now);

    const recentRegistrations = await Registration.find({ organizationId: req.orgId })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('eventId', 'title slug');

    res.json({
      stats: {
        totalEvents: events.length,
        activeEvents: events.filter((e) => e.status === 'published').length,
        totalRegistrations,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const events = await Event.find({ organizationId: req.orgId }).sort({ createdAt: -1 });
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  upload.fields([
    { name: 'banner', maxCount: 1 },
    { name: 'logo', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const parsed = createEventSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.issues[0].message });
      }

      const data = parsed.data;
      const slug = await generateUniqueSlug(Event, data.title);
      const bannerUrl = req.files?.banner?.[0] ? `/uploads/${req.files.banner[0].filename}` : '';
      const logoUrl = req.files?.logo?.[0] ? `/uploads/${req.files.logo[0].filename}` : '';

      const event = await Event.create({
        organizationId: req.orgId,
        slug,
        ...data,
        bannerUrl,
        logoUrl,
        landingPage: {
          template: 'modern',
          theme: { primaryColor: '#4f46e5', fontFamily: 'Inter' },
          hero: {
            heading: data.title,
            subheading: `${data.category} · ${data.mode === 'online' ? 'Online Event' : data.venue}`,
            highlights: ['Free Registration', 'Instant Confirmation'],
          },
          sections: [
            {
              id: 'sec-about',
              type: 'about',
              title: 'About the Event',
              visible: true,
              content: { text: data.description },
            },
            {
              id: 'sec-venue',
              type: 'venue',
              title: 'Venue Details',
              visible: true,
              content: {
                address: data.venue,
                mode: data.mode,
                notes: `${data.startTime} - ${data.endTime}`,
              },
            },
            {
              id: 'sec-contact',
              type: 'contact',
              title: 'Contact Information',
              visible: true,
              content: {
                organizer: data.organizerDetails || req.org.name,
                contact: data.contactInfo || req.org.email,
              },
            },
          ],
        },
      });

      // Create a default General ticket category so the event is ready to publish
      await TicketCategory.create({
        eventId: event._id,
        name: 'General Admission',
        description: 'Standard free entry pass',
        quantity: data.maxCapacity || 100,
      });

      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/:id', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const tickets = await TicketCategory.find({ eventId: event._id }).sort({ createdAt: 1 });
    const registrationCount = await Registration.countDocuments({ eventId: event._id });
    res.json({ event, tickets, registrationCount });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const updatable = [
      'title',
      'description',
      'category',
      'date',
      'startTime',
      'endTime',
      'mode',
      'venue',
      'organizerDetails',
      'contactInfo',
      'status',
      'maxCapacity',
      'registrationStart',
      'registrationEnd',
      'landingPage',
      'formFields',
      'bannerUrl',
      'logoUrl',
    ];

    updatable.forEach((field) => {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field];
      }
    });

    await event.save();
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/upload', upload.single('image'), async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });
    if (!req.file) return res.status(400).json({ message: 'No image file provided' });

    const imageUrl = `/uploads/${req.file.filename}`;
    const target = req.body.target; // 'banner' | 'logo' | 'custom'
    if (target === 'banner') {
      event.bannerUrl = imageUrl;
      await event.save();
    } else if (target === 'logo') {
      event.logoUrl = imageUrl;
      await event.save();
    }

    res.json({ imageUrl, event });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    await TicketCategory.deleteMany({ eventId: event._id });
    await Registration.deleteMany({ eventId: event._id });
    await event.deleteOne();

    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// Ticket Categories CRUD
router.post('/:id/tickets', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const { name, description, quantity } = req.body;
    if (!name || !quantity || Number(quantity) < 1) {
      return res.status(400).json({ message: 'Ticket name and positive quantity are required' });
    }

    const ticket = await TicketCategory.create({
      eventId: event._id,
      name: String(name).trim(),
      description: description || '',
      quantity: Number(quantity),
    });

    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/tickets/:ticketId', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const ticket = await TicketCategory.findOne({ _id: req.params.ticketId, eventId: event._id });
    if (!ticket) return res.status(404).json({ message: 'Ticket category not found' });

    if (req.body.name !== undefined) ticket.name = req.body.name;
    if (req.body.description !== undefined) ticket.description = req.body.description;
    if (req.body.quantity !== undefined) {
      const qty = Number(req.body.quantity);
      if (qty < ticket.registeredCount) {
        return res.status(400).json({
          message: `Quantity cannot be less than already registered (${ticket.registeredCount})`,
        });
      }
      ticket.quantity = qty;
    }

    await ticket.save();
    res.json({ ticket });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/tickets/:ticketId', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const ticket = await TicketCategory.findOne({ _id: req.params.ticketId, eventId: event._id });
    if (!ticket) return res.status(404).json({ message: 'Ticket category not found' });
    if (ticket.registeredCount > 0) {
      return res.status(400).json({ message: 'Cannot delete a ticket category with existing registrations' });
    }

    await ticket.deleteOne();
    res.json({ message: 'Ticket category deleted' });
  } catch (err) {
    next(err);
  }
});

// Event Participants Management & CSV Export
router.get('/:id/registrations', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const { search, ticketCategoryId, dateFrom, dateTo } = req.query;
    const filter = { eventId: event._id };

    if (ticketCategoryId) {
      filter.ticketCategoryId = ticketCategoryId;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { participantName: regex },
        { participantEmail: regex },
        { participantPhone: regex },
        { registrationCode: regex },
      ];
    }

    const registrations = await Registration.find(filter).sort({ createdAt: -1 });
    const tickets = await TicketCategory.find({ eventId: event._id });

    res.json({ registrations, tickets });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/registrations/export', async (req, res, next) => {
  try {
    const { event, error } = await getOwnedEvent(req.params.id, req.orgId);
    if (error) return res.status(error.status).json({ message: error.message });

    const registrations = await Registration.find({ eventId: event._id }).sort({ createdAt: -1 });
    const dynamicHeaders = event.formFields.map((f) => f.label);
    const headers = ['Registration ID', 'Ticket Category', 'Registered At', ...dynamicHeaders];

    const escapeCsv = (val) => {
      const str = Array.isArray(val) ? val.join('; ') : String(val ?? '');
      if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = registrations.map((reg) => {
      const base = [
        reg.registrationCode,
        reg.ticketCategoryName,
        new Date(reg.createdAt).toISOString(),
      ];
      const dynamicVals = event.formFields.map((f) => reg.responses?.[f.id] ?? '');
      return [...base, ...dynamicVals].map(escapeCsv).join(',');
    });

    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
