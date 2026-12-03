process.env.ADMIN_RATE_LIMIT = '100';
const request = require('supertest');
const h = require('./helpers');

let app;

beforeAll(async () => {
  await h.connect();
  app = require('../src/app');
});
afterAll(h.disconnect);

const ADMIN_GETS = [
  'me', 'dashboard', 'profile', 'settings', 'projects', 'certificates', 'experience',
  'education', 'skills', 'messages', 'media', 'analytics/visitors',
];

describe('admin authentication (real Clerk middleware)', () => {
  test.each(ADMIN_GETS)('GET /admin/%s without a token is 401', async (path) => {
    const res = await request(app).get(`/api/v1/admin/${path}`);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('malformed bearer token is 401, never 500', async () => {
    const res = await request(app).get('/api/v1/admin/me').set('Authorization', 'Bearer a.b.c');
    expect(res.status).toBe(401);
  });

  test('random string bearer token is 401', async () => {
    const res = await request(app).get('/api/v1/admin/me').set('Authorization', 'Bearer notajwt');
    expect(res.status).toBe(401);
  });

  test('non-bearer Authorization scheme is 401', async () => {
    const res = await request(app).get('/api/v1/admin/me').set('Authorization', 'Basic YWRtaW46YWRtaW4=');
    expect(res.status).toBe(401);
  });

  test('legacy X-Admin-Key header grants nothing', async () => {
    const res = await request(app).get('/api/v1/admin/messages').set('X-Admin-Key', 'anything');
    expect(res.status).toBe(401);
  });

  test('forged identity headers or body are ignored', async () => {
    const res = await request(app)
      .post('/api/v1/admin/projects')
      .set('x-admin', 'true')
      .set('x-user-id', 'user_admin')
      .send({ title: 'x', admin: true, userId: 'user_admin' });
    expect(res.status).toBe(401);
  });

  test.each(['post', 'patch', 'put', 'delete'])('%s on admin routes without token is 401', async (verb) => {
    const res = await request(app)[verb]('/api/v1/admin/projects/' + 'a'.repeat(24)).send({});
    expect([401, 404]).toContain(res.status);
    if (res.status === 404) throw new Error('route should require auth before resolving');
  });

  test('denied attempts are written to the audit log', async () => {
    const AuditLog = require('../src/models/AuditLog.model');
    await AuditLog.deleteMany({});
    await request(app).get('/api/v1/admin/me');
    const logs = await AuditLog.find({ action: 'auth.denied' }).lean();
    expect(logs.length).toBeGreaterThan(0);
    expect(JSON.stringify(logs)).not.toMatch(/Bearer\s+\S+|sk_test|secret456/i);
  });

  test('legacy public admin routes are gone', async () => {
    expect((await request(app).get('/api/v1/visitors')).status).toBe(404);
    expect((await request(app).get('/api/v1/contact')).status).toBe(404);
    expect((await request(app).patch('/api/v1/contact/' + 'a'.repeat(24) + '/status')).status).toBe(404);
  });
});

describe('transport security', () => {
  test('disallowed CORS origin gets no CORS headers', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('allowed origin is echoed and no credentials are allowed', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', 'https://site.example');
    expect(res.headers['access-control-allow-origin']).toBe('https://site.example');
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  test('preflight allows Authorization header and PATCH/PUT/DELETE', async () => {
    const res = await request(app)
      .options('/api/v1/admin/projects')
      .set('Origin', 'https://site.example')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-headers']).toMatch(/Authorization/i);
    expect(res.headers['access-control-allow-methods']).toMatch(/PATCH/);
  });

  test('security headers present, x-powered-by hidden', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toMatch(/default-src 'none'/);
  });

  test('admin rate limit returns 429 after the quota', async () => {
    let last;
    for (let i = 0; i < 125; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      last = await request(app).get('/api/v1/admin/me');
    }
    expect(last.status).toBe(429);
  });
});
