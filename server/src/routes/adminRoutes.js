const express = require('express');
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { requireAdminAuth, getJwtSecret } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@eventflow.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';
  const { email, password } = req.body || {};

  if (email !== adminEmail || password !== adminPassword) {
    return res.status(401).json({ message: 'Invalid admin credentials' });
  }

  const token = jwt.sign({ role: 'admin', email: adminEmail }, getJwtSecret(), {
    expiresIn: '1d',
  });
  res.json({ token, admin: { email: adminEmail } });
});

router.get('/overview', requireAdminAuth, async (_req, res, next) => {
  try {
    const [organizations, events, totalRegistrations] = await Promise.all([
      Organization.find().select('-passwordHash').sort({ createdAt: -1 }),
      Event.find().populate('organizationId', 'name email').sort({ createdAt: -1 }),
      Registration.countDocuments(),
    ]);

    res.json({
      stats: {
        totalOrganizations: organizations.length,
        totalEvents: events.length,
        totalRegistrations,
      },
      organizations,
      events,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/organizations/:id/toggle', requireAdminAuth, async (req, res, next) => {
  try {
    const org = await Organization.findById(req.params.id).select('-passwordHash');
    if (!org) return res.status(404).json({ message: 'Organization not found' });

    org.isActive = !org.isActive;
    await org.save();
    res.json({ organization: org });
  } catch (err) {
    next(err);
  }
});

router.patch('/events/:id/takedown', requireAdminAuth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    event.status = event.status === 'cancelled' ? 'draft' : 'cancelled';
    await event.save();
    res.json({ event });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
