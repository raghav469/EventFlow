const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const Organization = require('../models/Organization');
const upload = require('../middleware/upload');
const { requireOrgAuth, getJwtSecret } = require('../middleware/auth');

const router = express.Router();

const signupSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(7, 'Valid phone number is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  description: z.string().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/signup', upload.single('logo'), async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }

    const { name, email, phone, password, description } = parsed.data;
    const existing = await Organization.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An organization with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const logoUrl = req.file ? `/uploads/${req.file.filename}` : '';

    const org = await Organization.create({
      name,
      email: email.toLowerCase(),
      phone,
      passwordHash,
      logoUrl,
      description,
    });

    const token = jwt.sign({ orgId: org._id.toString(), role: 'org' }, getJwtSecret(), {
      expiresIn: '7d',
    });

    res.status(201).json({
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }

    const { email, password } = parsed.data;
    const org = await Organization.findOne({ email: email.toLowerCase() });
    if (!org) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!org.isActive) {
      return res.status(403).json({ message: 'Your organization account has been deactivated by admin' });
    }

    const match = await bcrypt.compare(password, org.passwordHash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign({ orgId: org._id.toString(), role: 'org' }, getJwtSecret(), {
      expiresIn: '7d',
    });

    res.json({
      token,
      organization: {
        id: org._id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireOrgAuth, (req, res) => {
  res.json({ organization: req.org });
});

module.exports = router;
