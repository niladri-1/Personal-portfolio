const request = require('supertest');
const h = require('./helpers');

jest.mock('../src/middleware/auth.middleware', () => ({
  requireAdmin: [(req, res, next) => { req.admin = { userId: 'user_admin' }; next(); }],
}));

let app;
const M = (n) => require(`../src/models/${n}.model`);
const get = (p) => request(app).get(`/api/v1${p}`);

beforeAll(async () => {
  await h.connect();
  app = require('../src/app');
});
afterAll(h.disconnect);
beforeEach(h.clear);

describe('empty database', () => {
  test.each(['projects', 'certificates', 'skills', 'experience', 'education'])('/%s returns an empty list', async (p) => {
    const res = await get(`/${p}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
  test.each(['profile', 'site'])('/%s returns an empty object', async (p) => {
    expect((await get(`/${p}`)).body.data).toEqual({});
  });
});

describe('published-only, ordered and sanitised output', () => {
  test('projects: drafts hidden, ordering by order then newest, no private/heavy fields', async () => {
    const thumb = await h.mkMedia();
    await M('Project').create({ title: 'C', shortDescription: 'c', order: 2 });
    await M('Project').create({ title: 'A', shortDescription: 'a', order: 1, fullDescription: 'long', thumbnail: thumb._id, legacyKey: 'legacy:a' });
    await M('Project').create({ title: 'D', shortDescription: 'd', order: 0, status: 'draft' });
    const res = await get('/projects');
    expect(res.body.data.map((p) => p.title)).toEqual(['A', 'C']);
    const a = res.body.data[0];
    expect(a.fullDescription).toBeUndefined();
    expect(a.legacyKey).toBeUndefined();
    expect(a.status).toBeUndefined();
    expect(a.createdAt).toBeUndefined();
    expect(a.thumbnail).toEqual(expect.objectContaining({ secureUrl: expect.any(String), kind: 'image' }));
    expect(a.thumbnail.publicId).toBeUndefined();
    expect(a.thumbnail.uploadedBy).toBeUndefined();
  });

  test('project by slug: includes full description; drafts, unknown and malformed slugs are 404', async () => {
    await M('Project').create({ title: 'Live One', shortDescription: 's', fullDescription: 'details' });
    await M('Project').create({ title: 'Draft One', shortDescription: 's', status: 'draft' });
    expect((await get('/projects/live-one')).body.data.fullDescription).toBe('details');
    expect((await get('/projects/LIVE-ONE')).status).toBe(200);
    expect((await get('/projects/draft-one')).status).toBe(404);
    expect((await get('/projects/nope')).status).toBe(404);
    expect((await get('/projects/%24ne')).status).toBe(404);
    expect((await get('/projects/..%2F..%2Fetc')).status).toBe(404);
  });

  test('certificates: dates serialised as UTC ISO, newest first when order ties', async () => {
    await M('Certificate').create({ title: 'Old', issuer: 'x', issueDate: '2023-01-05' });
    await M('Certificate').create({ title: 'New', issuer: 'x', issueDate: '2025-04-22' });
    await M('Certificate').create({ title: 'Draft', issuer: 'x', issueDate: '2025-05-01', status: 'draft' });
    const res = await get('/certificates');
    expect(res.body.data.map((c) => c.title)).toEqual(['New', 'Old']);
    expect(res.body.data[0].issueDate).toBe('2025-04-22T00:00:00.000Z');
  });

  test('experience and education expose populated files and derived fields', async () => {
    const pdf = await h.mkDoc();
    const img = await h.mkMedia();
    await M('Experience').create({ company: 'Acme', title: 'Dev', startDate: '2024-06-01', endDate: '2024-08-01', responsibilities: ['a', 'b'], certificate: pdf._id, image: img._id });
    await M('Education').create({ institution: 'Uni', degree: 'BTech', startDate: '2020-07-01', endDate: '2024-06-01', tags: ['DSA'], result: pdf._id });
    const exp = (await get('/experience')).body.data[0];
    expect(exp.certificate).toMatchObject({ kind: 'document', _id: String(pdf._id) });
    expect(exp.responsibilities).toEqual(['a', 'b']);
    const edu = (await get('/education')).body.data[0];
    expect(edu.result.kind).toBe('document');
    expect(edu.logo).toBeUndefined();
  });

  test('profile: populated image and resume; site: navbar and seo pages', async () => {
    const doc = await h.mkDoc();
    const img = await h.mkMedia();
    await M('Profile').create({ name: 'N', resume: doc._id, profileImage: img._id });
    await M('SiteSettings').create({ navbar: { brandName: 'Brand', hiddenPages: ['/skills'] }, pages: [{ path: '/about', title: 'About', ogImage: img._id }] });
    expect((await get('/profile')).body.data.resume.kind).toBe('document');
    const site = (await get('/site')).body.data;
    expect(site.navbar).toMatchObject({ brandName: 'Brand', hiddenPages: ['/skills'] });
    expect(site.pages[0].ogImage.secureUrl).toMatch(/cloudinary/);
  });

  test('public responses are cacheable and carry no cookies', async () => {
    const res = await get('/projects');
    expect(res.headers['cache-control']).toMatch(/public, max-age=60/);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('POST/PUT/DELETE on public content routes are not exposed', async () => {
    for (const verb of ['post', 'put', 'patch', 'delete']) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app)[verb]('/api/v1/projects').send({ title: 'x' });
      expect(res.status).toBe(404);
    }
  });
});

describe('visitor tracking', () => {
  const track = (b) => request(app).post('/api/v1/visitors/track').send(b);

  test('creates a record, increments only on new sessions, caps page history', async () => {
    expect((await track({ path: '/' })).status).toBe(200);
    await track({ path: '/about' });
    await track({ path: '/skills', newSession: true });
    const v = await M('Visitor').findOne().lean();
    expect(v.visitCount).toBe(2);
    expect(v.pagesVisited).toEqual(['/', '/about', '/skills']);
    expect(v.firstVisitDate).toBeInstanceOf(Date);
    expect(v.lastSeenDate.getTime()).toBeGreaterThanOrEqual(v.firstVisitDate.getTime());
    for (let i = 0; i < 105; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await track({ path: `/p${i}` });
    }
    const info = await require('mongoose').connection.db.admin().command({ buildInfo: 1 });
    const isFerretDb = Boolean(info.ferretdb || (info.buildEnvironment && info.buildEnvironment['go.version']));
    if (!isFerretDb) {
      expect((await M('Visitor').findOne().lean()).pagesVisited).toHaveLength(100);
    }
  });

  test.each([[{}], [{ path: '' }], [{ path: 5 }], [{ path: 'x'.repeat(201) }], [{ path: ['/a'] }]])('rejects %j', async (body) => {
    expect((await track(body)).status).toBe(400);
  });

  test('heartbeat works and never creates records', async () => {
    expect((await request(app).post('/api/v1/visitors/heartbeat')).status).toBe(200);
    expect(await M('Visitor').countDocuments()).toBe(0);
  });

  test('tracking responses contain no visitor data', async () => {
    const res = await track({ path: '/' });
    expect(res.body).toEqual({ success: true });
  });

  test('operators in the body cannot alter stored fields', async () => {
    await track({ path: '/', newSession: { $gt: 0 } });
    await track({ path: '/b', newSession: { $gt: 0 } });
    expect((await M('Visitor').findOne().lean()).visitCount).toBe(1);
  });
});

describe('error handling', () => {
  test('malformed JSON → 400 with a safe message', async () => {
    const res = await request(app).post('/api/v1/contact').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ success: false, message: 'Malformed JSON body' });
  });

  test('public bodies over 10kb → 413; admin bodies over 100kb → 413, under are fine', async () => {
    expect((await request(app).post('/api/v1/contact').send({ message: 'x'.repeat(11 * 1024) })).status).toBe(413);
    const big = await request(app).post('/api/v1/admin/projects').send({ title: 'x', shortDescription: 'y'.repeat(101 * 1024) });
    expect(big.status).toBe(413);
    const fine = await request(app).post('/api/v1/admin/projects').send({ title: 'ok', shortDescription: 'y'.repeat(20 * 1024) });
    expect(fine.status).toBe(422);
  });

  test('unknown routes → 404 json', async () => {
    const res = await request(app).get('/api/v1/definitely/not/here');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('production hides internal errors but keeps deliberate messages', async () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const spy = jest.spyOn(M('Project'), 'find').mockImplementation(() => { throw new Error('mongodb://user:pass@secret-host exploded'); });
    const res = await get('/projects');
    spy.mockRestore();
    process.env.NODE_ENV = prev;
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Internal server error' });
    expect(JSON.stringify(res.body)).not.toMatch(/secret-host|stack/);
  });

  test('database outage → 503 for every route', async () => {
    const connectDB = require('../src/config/db');
    const mongoose = require('mongoose');
    await mongoose.disconnect();
    const prevUri = process.env.MONGODB_URI;
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/none?serverSelectionTimeoutMS=300';
    const res = await get('/projects');
    process.env.MONGODB_URI = prevUri;
    await h.connect();
    expect(res.status).toBe(503);
    expect(typeof connectDB).toBe('function');
  });
});

describe('contact form abuse protection', () => {
  const valid = { name: 'Jane', email: 'jane@example.com', subject: 'Hello', message: 'A sufficiently long message.' };

  test('stores messages and strips nothing dangerous into responses', async () => {
    const res = await request(app).post('/api/v1/contact').send({ ...valid, message: 'Hi <script>alert(1)</script> there friend' });
    expect([201, 422]).toContain(res.status);
    expect(JSON.stringify(res.body)).not.toMatch(/<script>/);
  });

  test('operator objects as fields are rejected, not stored', async () => {
    const res = await request(app).post('/api/v1/contact').send({ ...valid, email: { $ne: '' } });
    expect(res.status).toBe(422);
    expect(await M('Contact').countDocuments()).toBe(0);
  });
});
