const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_fallback_secret_change_in_prod';
}

async function requireOrgAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role !== 'org' || !decoded.orgId) {
      return res.status(403).json({ message: 'Organization access required' });
    }

    const org = await Organization.findById(decoded.orgId).select('-passwordHash');
    if (!org) {
      return res.status(401).json({ message: 'Organization not found' });
    }
    if (!org.isActive) {
      return res.status(403).json({ message: 'Organization account is deactivated' });
    }

    req.org = org;
    req.orgId = org._id.toString();
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireAdminAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Admin authentication required' });
    }
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Admin privileges required' });
    }
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired admin token' });
  }
}

module.exports = { requireOrgAuth, requireAdminAuth, getJwtSecret };
