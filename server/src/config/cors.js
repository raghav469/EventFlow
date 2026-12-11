const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'https://eventflow-web-xi.vercel.app',
  'https://eventflow-client-chi.vercel.app',
];

function getAllowedOrigins() {
  const configuredOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...configuredOrigins]);
}

function isAllowedOrigin(origin) {
  return getAllowedOrigins().has(origin.replace(/\/$/, ''));
}

module.exports = { getAllowedOrigins, isAllowedOrigin };