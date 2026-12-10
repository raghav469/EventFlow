function toSlug(text) {
  return String(text || 'event')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function generateUniqueSlug(EventModel, title) {
  const base = toSlug(title) || 'event';
  let slug = base;
  let exists = await EventModel.findOne({ slug }).select('_id');
  while (exists) {
    const suffix = Math.random().toString(36).substring(2, 6);
    slug = `${base}-${suffix}`;
    exists = await EventModel.findOne({ slug }).select('_id');
  }
  return slug;
}

module.exports = { toSlug, generateUniqueSlug };
