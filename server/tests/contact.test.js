const request = require('supertest');
const h = require('./helpers');

jest.mock('dns', () => ({
  promises: { resolveMx: jest.fn(), resolve4: jest.fn(), resolve6: jest.fn() },
}));
jest.mock('../src/middleware/auth.middleware', () => ({
  requireAdmin: [(req, res, next) => { req.admin = { userId: 'user_admin' }; next(); }],
}));

const mockDns = require('dns').promises;

let app;
const send = (over = {}) =>
  request(app).post('/api/v1/contact').send({
    name: 'Jane Doe', email: 'jane@realdomain.com', subject: 'Hello there', message: 'This is a real message for you.', ...over,
  });
const notFound = () => Object.assign(new Error('nx'), { code: 'ENOTFOUND' });

beforeAll(async () => {
  process.env.EMAIL_DNS_CHECK = 'on';
  await h.connect();
  app = require('../src/app');
});
afterAll(async () => {
  process.env.EMAIL_DNS_CHECK = 'off';
  await h.disconnect();
});
beforeEach(async () => {
  await h.clear();
  Object.values(mockDns).forEach((f) => f.mockReset());
  mockDns.resolveMx.mockResolvedValue([{ exchange: 'mx.realdomain.com', priority: 10 }]);
});

describe('capital letters are allowed everywhere', () => {
  test.each([
    ['name', { name: 'NILADRI CHATTERJEE' }],
    ['subject', { subject: 'URGENT PROJECT INQUIRY' }],
    ['message', { message: 'HELLO I WOULD LIKE TO HIRE YOU FOR A PROJECT' }],
    ['all three', { name: 'JOHN SMITH', subject: 'HIRING', message: 'PLEASE CALL ME BACK TODAY THANKS' }],
  ])('all caps %s is accepted', async (_, over) => {
    const res = await send(over);
    expect(res.status).toBe(201);
    expect(JSON.stringify(res.body)).not.toMatch(/caps/i);
  });

  test('the stored message keeps its original casing', async () => {
    await send({ name: 'ABC DEF', message: 'KEEP MY CAPS PLEASE OK' });
    const stored = await require('../src/models/Contact.model').findOne().lean();
    expect(stored.name).toBe('ABC DEF');
    expect(stored.message).toBe('KEEP MY CAPS PLEASE OK');
  });
});

describe('ordinary names and words are never mistaken for profanity', () => {
  test.each([
    'Cassidy Hassan', 'Dickson Peacock', 'Scunthorpe Smith', 'ABC DEF', 'Mishra Assam', 'Cockburn', 'Shitaki Mushroom Farms',
  ])('name %s is accepted', async (name) => {
    expect((await send({ name })).status).toBe(201);
  });

  test('genuine profanity as a whole word is still blocked', async () => {
    const res = await send({ message: 'this is complete bullshit honestly' });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].message).toMatch(/inappropriate/);
  });

  test('a class assignment message is fine', async () => {
    expect((await send({ subject: 'Class assignment help', message: 'I have a bass guitar project to discuss.' })).status).toBe(201);
  });
});

describe('email address verification', () => {
  test.each([
    ['no @', 'janeexample.com'],
    ['no domain', 'jane@'],
    ['no tld', 'jane@localhost'],
    ['spaces', 'ja ne@example.com'],
    ['double dots', 'jane@exam..ple.com'],
    ['empty', ''],
  ])('rejects malformed email (%s)', async (_, email) => {
    const res = await send({ email });
    expect(res.status).toBe(422);
    expect(res.body.errors.some((e) => e.field === 'email')).toBe(true);
  });

  test('rejects disposable addresses', async () => {
    const res = await send({ email: 'x@mailinator.com' });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].message).toMatch(/Disposable/);
  });

  test('rejects domains that do not exist (no MX and no address records)', async () => {
    mockDns.resolveMx.mockRejectedValue(notFound());
    mockDns.resolve4.mockRejectedValue(notFound());
    mockDns.resolve6.mockRejectedValue(notFound());
    const res = await send({ email: 'jane@this-domain-does-not-exist.test' });
    expect(res.status).toBe(422);
    expect(res.body.errors).toEqual([{ field: 'email', message: expect.stringMatching(/real email address/) }]);
    expect(await require('../src/models/Contact.model').countDocuments()).toBe(0);
  });

  test('accepts domains with an MX record, or only an A record', async () => {
    expect((await send()).status).toBe(201);
    mockDns.resolveMx.mockRejectedValue(Object.assign(new Error('nodata'), { code: 'ENODATA' }));
    mockDns.resolve4.mockResolvedValue(['1.2.3.4']);
    expect((await send({ email: 'a@only-a-record.com' })).status).toBe(201);
  });

  test('a DNS outage or timeout never blocks a genuine visitor', async () => {
    mockDns.resolveMx.mockRejectedValue(Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }));
    expect((await send()).status).toBe(201);
    mockDns.resolveMx.mockRejectedValue(Object.assign(new Error('servfail'), { code: 'ESERVFAIL' }));
    expect((await send({ email: 'b@realdomain.com' })).status).toBe(201);
  });

  test('empty-record answers count as not found', async () => {
    mockDns.resolveMx.mockResolvedValue([]);
    mockDns.resolve4.mockResolvedValue([]);
    mockDns.resolve6.mockResolvedValue([]);
    expect((await send({ email: 'jane@empty.test' })).status).toBe(422);
  });

  test('gmail plus-addressing is normalised and email is lower-cased', async () => {
    await send({ email: 'Jane.Doe+news@GMAIL.com' });
    const stored = await require('../src/models/Contact.model').findOne().lean();
    expect(stored.email).toBe('jane.doe@gmail.com');
  });

  test('other validation (required, length) still applies', async () => {
    expect((await send({ name: '' })).status).toBe(422);
    expect((await send({ subject: '' })).status).toBe(422);
    expect((await send({ message: 'short' })).status).toBe(422);
    expect((await send({ message: 'x'.repeat(5001) })).status).toBe(422);
  });
});

describe('social links on the profile', () => {
  test('facebook, instagram, youtube are saved, public, and validated', async () => {
    const put = (b) => request(app).put('/api/v1/admin/profile').send(b);
    const ok = await put({ social: { facebook: 'https://facebook.com/me', instagram: 'https://instagram.com/me', youtube: 'https://youtube.com/@me', github: 'https://github.com/me' } });
    expect(ok.status).toBe(200);
    const pub = (await request(app).get('/api/v1/profile')).body.data.social;
    expect(pub).toMatchObject({ facebook: 'https://facebook.com/me', instagram: 'https://instagram.com/me', youtube: 'https://youtube.com/@me', github: 'https://github.com/me' });
    expect((await put({ social: { facebook: 'javascript:alert(1)' } })).status).toBe(422);
    expect((await put({ social: { instagram: 'not a url' } })).status).toBe(422);
    const after = (await request(app).get('/api/v1/profile')).body.data.social;
    expect(after.github).toBe('https://github.com/me');
  });
});
