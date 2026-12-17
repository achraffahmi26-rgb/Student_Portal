const crypto = require('crypto');

// Signed presence (QR) tokens: base64url(payload).base64url(HMAC-SHA256).
// Payload: { pid, sid, sch, nonce, exp } — presence id, student id,
// schedule id, random nonce (also stored on the Presence row) and expiry
// (unix seconds, 2 minutes after generation). Verification is constant
// time and rejects tampered or expired tokens.
const TOKEN_TTL_SECONDS = 120;

function secret() {
  const value = process.env.PRESENCE_TOKEN_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error('PRESENCE_TOKEN_SECRET or JWT_SECRET must be configured.');
  return value;
}

const base64url = (buffer) => Buffer.from(buffer).toString('base64url');

function signPresenceToken(payload) {
  const body = base64url(JSON.stringify(payload));
  const signature = crypto.createHmac('sha256', secret()).update(body).digest();
  return `${body}.${base64url(signature)}`;
}

// Returns { payload } on success or { error: 'invalid' | 'expired' }.
function verifyPresenceToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return { error: 'invalid' };
  const [body, signature] = token.split('.');
  if (!body || !signature) return { error: 'invalid' };

  const expected = crypto.createHmac('sha256', secret()).update(body).digest();
  let provided;
  try {
    provided = Buffer.from(signature, 'base64url');
  } catch {
    return { error: 'invalid' };
  }
  if (provided.length !== expected.length
    || !crypto.timingSafeEqual(provided, expected)) {
    return { error: 'invalid' };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return { error: 'invalid' };
  }
  if (!payload || !Number.isInteger(payload.pid) || typeof payload.nonce !== 'string') {
    return { error: 'invalid' };
  }
  if (!payload.exp || payload.exp * 1000 <= Date.now()) return { error: 'expired', payload };
  return { payload };
}

module.exports = { TOKEN_TTL_SECONDS, signPresenceToken, verifyPresenceToken };
