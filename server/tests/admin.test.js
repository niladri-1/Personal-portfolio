const request = require('supertest');
const h = require('./helpers');

jest.mock('../src/middleware/auth.middleware', () => ({
  requireAdmin: [
    (req, res, next) => {
      const who = req.headers['x-test-user'];
      if (!who) return res.status(401).json({ success: false, message: 'Authentication required' });
      if (who !== 'admin') return res.status(403).json({ success: false, message: 'Forbidden' });
      req.admin = { userId: 'user_admin' };
      return next();
    },
  ],
}));

let app;
const A = '/api/v1/admin';
const api = {
  get: (p, q) => request(app).get(A + p).query(q || {}).set(h.ADMIN),
  post: (p, b) => request(app).post(A + p).set(h.ADMIN).send(b),
  patch: (p, b) => request(app).patch(A + p).set(h.ADMIN).send(b),
  put: (p, b) => request(app).put(A + p).set(h.ADMIN).send(b),
  del: (p) => request(app).delete(A + p).set(h.ADMIN),
};

beforeAll(async () => {
  await h.connect();
  app = require('../src/app');
});
afterAll(h.disconnect);
beforeEach(h.clear);

describe('authorisation', () => {
  test('authenticated non-admin gets 403 on every verb', async () => {
    for (const [verb, path] of [['get', '/me'], ['get', '/projects'], ['post', '/projects'], ['put', '/profile'], ['delete', `/projects/${'a'.repeat(24)}`]]) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app)[verb](A + path).set(h.OTHER).send({});
      expect(res.status).toBe(403);
    }
  });

  test('admin reaches /me and dashboard', async () => {
    expect((await api.get('/me')).body.data).toEqual({ admin: true, userId: 'user_admin' });
    const d = (await api.get('/dashboard')).body.data;
    expect(d.counts).toMatchObject({ projects: 0, certificates: 0, skills: 0, messages: 0, visitors: 0 });
  });

  test('responses are never cached', async () => {
    expect((await api.get('/me')).headers['cache-control']).toBe('no-store');
  });
});

describe.each([
  ['projects', { title: 'Alpha', shortDescription: 'first' }, { title: 'Beta', shortDescription: 'second' }, 'title'],
  ['certificates', { title: 'Cert A', issuer: 'Org', issueDate: '2025-04-22' }, { title: 'Cert B', issuer: 'Org', issueDate: '2024-01-02' }, 'title'],
  ['experience', { company: 'Acme', title: 'Dev', startDate: '2024-06-01' }, { company: 'Beta', title: 'QA', startDate: '2023-01-01' }, 'company'],
  ['education', { institution: 'Uni', degree: 'BTech', startDate: '2020-07-01' }, { institution: 'School', degree: 'HS', startDate: '2018-01-01' }, 'institution'],
])('%s CRUD', (name, one, two, field) => {
  test('create, read, update, delete lifecycle', async () => {
    const created = await api.post(`/${name}`, one);
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    expect((await api.get(`/${name}/${id}`)).body.data[field]).toBe(one[field]);

    const upd = await api.patch(`/${name}/${id}`, { order: 7, status: 'draft' });
    expect(upd.status).toBe(200);
    expect(upd.body.data.order).toBe(7);
    expect(upd.body.data.status).toBe('draft');
    expect(upd.body.data[field]).toBe(one[field]);

    expect((await api.del(`/${name}/${id}`)).status).toBe(200);
    expect((await api.get(`/${name}/${id}`)).status).toBe(404);
    expect((await api.del(`/${name}/${id}`)).status).toBe(404);
  });

  test('paginates, filters by status and searches', async () => {
    await api.post(`/${name}`, one);
    await api.post(`/${name}`, { ...two, status: 'draft' });

    const all = await api.get(`/${name}`, { limit: 1 });
    expect(all.body.meta).toMatchObject({ page: 1, limit: 1, total: 2, pages: 2 });
    expect(all.body.data).toHaveLength(1);

    const page2 = await api.get(`/${name}`, { limit: 1, page: 2 });
    expect(page2.body.data).toHaveLength(1);

    const drafts = await api.get(`/${name}`, { status: 'draft' });
    expect(drafts.body.data.map((d) => d[field])).toEqual([two[field]]);

    const search = await api.get(`/${name}`, { q: one[field].slice(0, 3).toLowerCase() });
    expect(search.body.data.map((d) => d[field])).toContain(one[field]);
  });

  test('clamps absurd paging values', async () => {
    const res = await api.get(`/${name}`, { page: -5, limit: 100000 });
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.limit).toBeLessThanOrEqual(100);
    const junk = await api.get(`/${name}`, { page: 'abc', limit: 'xyz' });
    expect(junk.status).toBe(200);
  });

  test('mass assignment: protected fields are ignored', async () => {
    const forged = '507f1f77bcf86cd799439011';
    const res = await api.post(`/${name}`, { ...one, _id: forged, legacyKey: 'evil', createdAt: '2000-01-01', __v: 9, $set: { x: 1 } });
    expect(res.status).toBe(201);
    expect(res.body.data._id).not.toBe(forged);
    expect(res.body.data.legacyKey).toBeUndefined();
    expect(new Date(res.body.data.createdAt).getFullYear()).toBeGreaterThan(2020);
  });

  test('NoSQL operators in search and filters are neutralised', async () => {
    await api.post(`/${name}`, one);
    const q = await request(app).get(`${A}/${name}?q[$ne]=zzz&status[$ne]=x&page[$gt]=0`).set(h.ADMIN);
    expect(q.status).toBe(200);
    const body = await api.post(`/${name}`, { ...one, [field]: { $gt: '' } });
    expect([201, 422]).toContain(body.status);
    if (body.status === 201) expect(typeof body.body.data[field]).toBe('string');
  });

  test('regex metacharacters in search are escaped (no ReDoS / wildcard)', async () => {
    await api.post(`/${name}`, one);
    const res = await api.get(`/${name}`, { q: '.*' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
    expect((await api.get(`/${name}`, { q: '(((((a+)+)+)+)+)+$' })).status).toBe(200);
  });

  test('invalid ids → 400, unknown ids → 404, empty create → 422', async () => {
    expect((await api.get(`/${name}/not-an-id`)).status).toBe(400);
    expect((await api.patch(`/${name}/123`, {})).status).toBe(400);
    expect((await api.del(`/${name}/${'f'.repeat(24)}`)).status).toBe(404);
    expect((await api.patch(`/${name}/${'f'.repeat(24)}`, {})).status).toBe(404);
    expect((await api.post(`/${name}`, {})).status).toBe(422);
  });

  test('references to missing media are rejected', async () => {
    const mediaField = { projects: 'thumbnail', certificates: 'file', experience: 'logo', education: 'image' }[name];
    const res = await api.post(`/${name}`, { ...one, [mediaField]: 'f'.repeat(24) });
    expect(res.status).toBe(422);
    const bad = await api.post(`/${name}`, { ...one, [mediaField]: 'garbage' });
    expect(bad.status).toBe(422);
  });

  test('media references are populated and survive updates', async () => {
    const mediaField = { projects: 'thumbnail', certificates: 'file', experience: 'logo', education: 'image' }[name];
    const media = await h.mkMedia();
    const created = await api.post(`/${name}`, { ...one, [mediaField]: String(media._id) });
    expect(created.body.data[mediaField].secureUrl).toMatch(/cloudinary/);
    const id = created.body.data._id;
    const cleared = await api.patch(`/${name}/${id}`, { [mediaField]: null });
    expect(cleared.body.data[mediaField]).toBeNull();
  });
});

describe('project specifics', () => {
  test('duplicate slug → 409 with a clear message', async () => {
    await api.post('/projects', { title: 'Same', shortDescription: 'a' });
    const dup = await api.post('/projects', { title: 'Same', shortDescription: 'b' });
    expect(dup.status).toBe(409);
    expect(dup.body.message).toMatch(/slug already exists|same unique value already exists/);
  });

  test('blank slug on update regenerates from the title', async () => {
    const c = await api.post('/projects', { title: 'Hello World', shortDescription: 'a' });
    const u = await api.patch(`/projects/${c.body.data._id}`, { slug: '' });
    expect(u.body.data.slug).toBe('hello-world');
  });

  test('javascript: urls are rejected with field errors', async () => {
    const res = await api.post('/projects', { title: 'X', shortDescription: 'a', githubUrl: 'javascript:alert(1)' });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('githubUrl');
  });

  test('multiple images preserved in order', async () => {
    const [a, b, c] = await Promise.all([h.mkMedia(), h.mkMedia(), h.mkMedia()]);
    const ids = [c, a, b].map((m) => String(m._id));
    const res = await api.post('/projects', { title: 'Imgs', shortDescription: 'a', images: ids });
    expect(res.body.data.images.map((i) => i._id)).toEqual(ids);
  });

  test('draft projects are excluded from the public API', async () => {
    await api.post('/projects', { title: 'Hidden', shortDescription: 'a', status: 'draft' });
    const res = await request(app).get('/api/v1/projects');
    expect(res.body.data).toEqual([]);
  });
});

describe('profile pages share one document without clobbering each other', () => {
  test('Home → About → Contact saves accumulate', async () => {
    await api.put('/profile', { name: 'Niladri', title: 'Dev', heroHeadline: 'Hi', shortIntro: 'Intro', social: { linkedInFollowers: '4000+' } });
    await api.put('/profile', { aboutParagraphs: ['p1', 'p2'], quickFacts: ['f'], interests: ['AI'], achievements: [{ icon: 'code', title: 'T', description: 'D' }] });
    await api.put('/profile', {
      email: 'Hello@Example.com', phone: '+91 62965 54939', timezone: 'Asia/Kolkata', location: 'Kolkata',
      officeHours: { weekday: 'Mon-Fri' }, social: { github: 'https://github.com/x', linkedin: 'https://linkedin.com/in/x', twitterHandle: '@x' },
      footerBlurb: 'Footer text',
    });
    const p = (await api.get('/profile')).body.data;
    expect(p.name).toBe('Niladri');
    expect(p.heroHeadline).toBe('Hi');
    expect(p.aboutParagraphs).toEqual(['p1', 'p2']);
    expect(p.email).toBe('hello@example.com');
    expect(p.timezone).toBe('Asia/Kolkata');
    expect(p.social).toMatchObject({ linkedInFollowers: '4000+', github: 'https://github.com/x', twitterHandle: '@x' });
    expect(p.officeHours.weekday).toBe('Mon-Fri');
  });

  test('saving Contact first (no name yet) works', async () => {
    const res = await api.put('/profile', { email: 'a@b.co', timezone: 'UTC' });
    expect(res.status).toBe(200);
  });

  test('invalid timezone / email / url are rejected with 422', async () => {
    expect((await api.put('/profile', { timezone: 'IST (UTC+5:30)' })).status).toBe(422);
    expect((await api.put('/profile', { email: 'bad' })).status).toBe(422);
    expect((await api.put('/profile', { social: { github: 'javascript:1' } })).status).toBe(422);
  });

  test('unknown fields, key tampering and operators are ignored', async () => {
    await api.put('/profile', { name: 'A', key: 'other', isAdmin: true, $set: { name: 'hacked' }, social: { 'a.b': 1, '$x': 2 } });
    const Profile = require('../src/models/Profile.model');
    expect(await Profile.countDocuments()).toBe(1);
    const doc = await Profile.findOne().lean();
    expect(doc.key).toBe('main');
    expect(doc.name).toBe('A');
    expect(doc.isAdmin).toBeUndefined();
  });

  test('resume and profile image refs are validated and populated', async () => {
    const doc = await h.mkDoc();
    const img = await h.mkMedia();
    const res = await api.put('/profile', { resume: String(doc._id), profileImage: String(img._id) });
    expect(res.body.data.resume.format).toBe('pdf');
    expect((await api.put('/profile', { resume: 'f'.repeat(24) })).status).toBe(422);
  });

  test('public profile exposes no internal fields', async () => {
    await api.put('/profile', { name: 'A' });
    const res = await request(app).get('/api/v1/profile');
    expect(res.body.data.key).toBeUndefined();
    expect(res.body.data.createdAt).toBeUndefined();
    expect(res.headers['cache-control']).toMatch(/public/);
  });

  test('public profile before setup is an empty object, not an error', async () => {
    const res = await request(app).get('/api/v1/profile');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({});
  });
});

describe('navbar and site settings', () => {
  test('brand, logo and hidden pages are saved and exposed publicly', async () => {
    const logo = await h.mkMedia();
    const res = await api.put('/settings', { navbar: { brandName: 'Nil', logo: String(logo._id), hiddenPages: ['/skills', '/certificates'] } });
    expect(res.status).toBe(200);
    const site = (await request(app).get('/api/v1/site')).body.data;
    expect(site.navbar.brandName).toBe('Nil');
    expect(site.navbar.logo.secureUrl).toMatch(/cloudinary/);
    expect(site.navbar.hiddenPages).toEqual(['/skills', '/certificates']);
  });

  test('navbar and SEO edits do not overwrite each other', async () => {
    await api.put('/settings', { navbar: { hiddenPages: ['/skills'] } });
    await api.put('/settings', { siteName: 'Site', pages: [{ path: '/about', title: 'About me' }] });
    await api.put('/settings', { navbar: { brandName: 'B' } });
    const s = (await api.get('/settings')).body.data;
    expect(s.navbar.hiddenPages).toEqual(['/skills']);
    expect(s.navbar.brandName).toBe('B');
    expect(s.pages[0].title).toBe('About me');
  });

  test('un-hiding pages by sending an empty list works', async () => {
    await api.put('/settings', { navbar: { hiddenPages: ['/skills'] } });
    await api.put('/settings', { navbar: { hiddenPages: [] } });
    expect((await api.get('/settings')).body.data.navbar.hiddenPages).toEqual([]);
  });

  test('cannot hide Home or arbitrary paths', async () => {
    expect((await api.put('/settings', { navbar: { hiddenPages: ['/'] } })).status).toBe(422);
    expect((await api.put('/settings', { navbar: { hiddenPages: ['/admin'] } })).status).toBe(422);
  });

  test('settings validation: duplicate paths, bad base url, missing og image', async () => {
    expect((await api.put('/settings', { pages: [{ path: '/a' }, { path: '/a' }] })).status).toBe(422);
    expect((await api.put('/settings', { baseUrl: 'javascript:1' })).status).toBe(422);
    expect((await api.put('/settings', { defaultOgImage: 'f'.repeat(24) })).status).toBe(422);
    expect((await api.put('/settings', { navbar: { logo: 'f'.repeat(24) } })).status).toBe(422);
  });

  test('old /seo endpoint no longer exists', async () => {
    expect((await request(app).get('/api/v1/seo')).status).toBe(404);
  });
});

describe('skills', () => {
  test('category and skill CRUD, grouped public output', async () => {
    const cat = (await api.post('/skill-categories', { name: 'Frontend', iconKey: 'code', order: 1 })).body.data;
    const hiddenCat = (await api.post('/skill-categories', { name: 'Secret', visible: false })).body.data;
    await api.post('/skill-categories', { name: 'Empty' });
    const s1 = (await api.post('/skills', { name: 'React', category: cat._id, iconKey: 'react', order: 2 })).body.data;
    await api.post('/skills', { name: 'CSS', category: cat._id, order: 1 });
    await api.post('/skills', { name: 'Off', category: cat._id, visible: false });
    await api.post('/skills', { name: 'Hidden', category: hiddenCat._id });

    const list = (await api.get('/skills')).body.data;
    expect(list.categories).toHaveLength(3);
    expect(list.skills).toHaveLength(4);

    const pub = (await request(app).get('/api/v1/skills')).body.data;
    expect(pub).toHaveLength(1);
    expect(pub[0].name).toBe('Frontend');
    expect(pub[0].items.map((i) => i.name)).toEqual(['CSS', 'React']);

    const upd = await api.patch(`/skills/${s1._id}`, { name: 'React.js' });
    expect(upd.body.data.name).toBe('React.js');
    expect((await api.del(`/skills/${s1._id}`)).status).toBe(200);
  });

  test('duplicate skill in same category → 409; unknown category → 422', async () => {
    const cat = (await api.post('/skill-categories', { name: 'C' })).body.data;
    await api.post('/skills', { name: 'X', category: cat._id });
    expect((await api.post('/skills', { name: 'X', category: cat._id })).status).toBe(409);
    expect((await api.post('/skills', { name: 'Y', category: 'f'.repeat(24) })).status).toBe(422);
    expect((await api.post('/skills', { name: 'Y' })).status).toBe(422);
  });

  test('deleting a non-empty category is blocked; empty one works', async () => {
    const cat = (await api.post('/skill-categories', { name: 'C' })).body.data;
    const s = (await api.post('/skills', { name: 'X', category: cat._id })).body.data;
    expect((await api.del(`/skill-categories/${cat._id}`)).status).toBe(409);
    await api.del(`/skills/${s._id}`);
    expect((await api.del(`/skill-categories/${cat._id}`)).status).toBe(200);
  });

  test('duplicate category names → 409', async () => {
    await api.post('/skill-categories', { name: 'Same' });
    expect((await api.post('/skill-categories', { name: 'Same' })).status).toBe(409);
  });
});

describe('messages', () => {
  const submit = (over = {}) =>
    request(app).post('/api/v1/contact').send({ name: 'Jane Doe', email: 'jane@example.com', subject: 'Hello there', message: 'This is a real message for you.', ...over });

  test('public submission, admin list, read/unread/replied, delete', async () => {
    expect((await submit()).status).toBe(201);
    const list = (await api.get('/messages')).body;
    expect(list.data).toHaveLength(1);
    expect(list.data[0].status).toBe('unread');
    expect(list.data[0].ipAddress).toBeUndefined();
    expect(list.data[0].userAgent).toBeUndefined();
    const id = list.data[0]._id;

    const read = (await api.patch(`/messages/${id}`, { status: 'read' })).body.data;
    expect(read.status).toBe('read');
    expect(read.readAt).toBeTruthy();
    expect((await api.patch(`/messages/${id}`, { status: 'unread' })).body.data.readAt).toBeNull();
    expect((await api.patch(`/messages/${id}`, { status: 'replied' })).body.data.status).toBe('replied');
    expect((await api.del(`/messages/${id}`)).status).toBe(200);
    expect((await api.get('/messages')).body.data).toHaveLength(0);
  });

  test('filtering by status and searching', async () => {
    await submit({ name: 'Alpha Person', subject: 'Project inquiry' });
    await submit({ name: 'Beta Person', email: 'beta@example.com', subject: 'Job offer' });
    const first = (await api.get('/messages', { q: 'alpha' })).body.data;
    expect(first).toHaveLength(1);
    await api.patch(`/messages/${first[0]._id}`, { status: 'read' });
    expect((await api.get('/messages', { status: 'unread' })).body.data).toHaveLength(1);
    expect((await api.get('/messages', { q: 'JOB' })).body.data).toHaveLength(1);
    expect((await api.get('/messages', { q: '[' })).status).toBe(200);
  });

  test('invalid statuses and ids are rejected', async () => {
    await submit();
    const id = (await api.get('/messages')).body.data[0]._id;
    expect((await api.patch(`/messages/${id}`, { status: 'archived' })).status).toBe(422);
    expect((await api.patch(`/messages/${id}`, {})).status).toBe(422);
    expect((await api.patch('/messages/zzz', { status: 'read' })).status).toBe(400);
    expect((await api.del(`/messages/${'f'.repeat(24)}`)).status).toBe(404);
  });

  test('public form rejects invalid input and never lists messages', async () => {
    expect((await submit({ email: 'nope' })).status).toBe(422);
    expect((await submit({ name: '' })).status).toBe(422);
    expect((await request(app).get('/api/v1/contact')).status).toBe(404);
  });

  test('dashboard counts unread messages', async () => {
    await submit();
    await submit({ email: 'b@example.com' });
    const counts = (await api.get('/dashboard')).body.data.counts;
    expect(counts.messages).toBe(2);
    expect(counts.unreadMessages).toBe(2);
  });
});

describe('dashboard and audit log', () => {
  test('records create/update/delete without leaking ip or secrets', async () => {
    const p = (await api.post('/projects', { title: 'Audit', shortDescription: 'a' })).body.data;
    await api.patch(`/projects/${p._id}`, { order: 1 });
    await api.del(`/projects/${p._id}`);
    const activity = (await api.get('/dashboard')).body.data.recentActivity;
    expect(activity.map((a) => a.action)).toEqual(expect.arrayContaining(['Project.create', 'Project.update', 'Project.delete']));
    expect(JSON.stringify(activity)).not.toMatch(/ip|userAgent/);
  });

  test('analytics endpoint is admin only and returns visitor records', async () => {
    await request(app).post('/api/v1/visitors/track').send({ path: '/about', newSession: true });
    expect((await request(app).get(`${A}/analytics/visitors`)).status).toBe(401);
    const res = await api.get('/analytics/visitors');
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].pagesVisited).toEqual(['/about']);
    expect(res.body.data[0].firstVisitDate).toBeTruthy();
  });
});
