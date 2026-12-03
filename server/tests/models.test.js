const h = require('./helpers');

const M = (name) => require(`../src/models/${name}.model`);

beforeAll(h.connect);
afterAll(h.disconnect);
beforeEach(h.clear);

describe('Project', () => {
  const base = { title: 'My App', shortDescription: 'desc' };

  test('slug is generated from the title', async () => {
    const p = await M('Project').create({ ...base, title: '  Café & Crème: Édition #2!! ' });
    expect(p.slug).toBe('cafe-creme-edition-2');
  });

  test('slug must be unique (409-class duplicate)', async () => {
    await M('Project').create(base);
    await expect(M('Project').create(base)).rejects.toMatchObject({ code: 11000 });
  });

  test.each(['javascript:alert(1)', 'data:text/html,hi', 'ftp://x.y', 'not a url', '//evil.com'])(
    'rejects unsafe or invalid url %s',
    async (url) => {
      await expect(M('Project').create({ ...base, githubUrl: url })).rejects.toThrow(/http\(s\) URL/);
    },
  );

  test('accepts empty and https urls', async () => {
    const p = await M('Project').create({ ...base, githubUrl: '', liveUrl: 'https://a.b/c?d=1' });
    expect(p.liveUrl).toBe('https://a.b/c?d=1');
  });

  test('unicode-only title cannot produce an empty slug silently', async () => {
    await expect(M('Project').create({ ...base, title: '!!!' })).rejects.toThrow(/slug/i);
  });

  test('order bounds and status enum', async () => {
    await expect(M('Project').create({ ...base, order: -1 })).rejects.toThrow();
    await expect(M('Project').create({ ...base, status: 'hidden' })).rejects.toThrow();
  });

  test('too many technologies / images rejected', async () => {
    await expect(
      M('Project').create({ ...base, technologies: Array.from({ length: 31 }, (_, i) => `t${i}`) }),
    ).rejects.toThrow(/Maximum 30/);
  });
});

describe('Certificate / Experience / Education dates', () => {
  test('certificate expiration before issue date is rejected', async () => {
    await expect(
      M('Certificate').create({ title: 't', issuer: 'i', issueDate: '2025-05-01', expirationDate: '2025-04-01' }),
    ).rejects.toThrow(/Expiration date/);
  });

  test('same-day expiration is accepted', async () => {
    await expect(
      M('Certificate').create({ title: 't', issuer: 'i', issueDate: '2025-05-01', expirationDate: '2025-05-01' }),
    ).resolves.toBeTruthy();
  });

  test('experience end before start is rejected', async () => {
    await expect(
      M('Experience').create({ company: 'c', title: 't', startDate: '2024-08-01', endDate: '2024-06-01' }),
    ).rejects.toThrow(/End date/);
  });

  test('current experience clears the end date', async () => {
    const e = await M('Experience').create({
      company: 'c', title: 't', startDate: '2024-08-01', endDate: '2025-01-01', current: true,
    });
    expect(e.endDate).toBeNull();
  });

  test('education ranges, unknown employment type', async () => {
    await expect(
      M('Education').create({ institution: 'i', degree: 'd', startDate: '2020-07-01', endDate: '2019-01-01' }),
    ).rejects.toThrow(/End date/);
    await expect(
      M('Experience').create({ company: 'c', title: 't', startDate: '2024-01-01', employmentType: 'Volunteer' }),
    ).rejects.toThrow();
  });

  test('education no longer has a logo field', () => {
    expect(M('Education').schema.path('logo')).toBeUndefined();
  });

  test('invalid date strings are rejected', async () => {
    await expect(
      M('Certificate').create({ title: 't', issuer: 'i', issueDate: 'not-a-date' }),
    ).rejects.toThrow();
  });
});

describe('Profile', () => {
  test('can be created empty (About/Contact can be saved before Home)', async () => {
    await expect(M('Profile').create({ key: 'main' })).resolves.toBeTruthy();
  });

  test('phoneRaw and whatsapp derived from phone', async () => {
    const p = await M('Profile').create({ phone: '+91 62965-54939' });
    expect(p.phoneRaw).toBe('+916296554939');
    expect(p.whatsapp).toBe('+916296554939');
  });

  test('explicit whatsapp is preserved', async () => {
    const p = await M('Profile').create({ phone: '+1 555 0100', whatsapp: '+15550101' });
    expect(p.whatsapp).toBe('+15550101');
  });

  test.each(['Asia/Kolkata', 'America/Argentina/Buenos_Aires', 'UTC', 'Pacific/Kiritimati', ''])(
    'accepts timezone %p',
    async (timezone) => {
      await expect(M('Profile').create({ timezone })).resolves.toBeTruthy();
    },
  );

  test.each(['IST (UTC+5:30)', 'Mars/Olympus', '<script>', 'asia kolkata'])('rejects timezone %p', async (timezone) => {
    await expect(M('Profile').create({ timezone })).rejects.toThrow(/timezone/i);
  });

  test('email / twitter / url validation', async () => {
    await expect(M('Profile').create({ email: 'nope' })).rejects.toThrow(/email/i);
    await expect(M('Profile').create({ social: { twitterHandle: 'too long handle!' } })).rejects.toThrow();
    await expect(M('Profile').create({ social: { github: 'javascript:1' } })).rejects.toThrow();
  });

  test('singleton key is unique', async () => {
    await M('Profile').create({});
    await expect(M('Profile').create({})).rejects.toMatchObject({ code: 11000 });
  });

  test('achievement icon must be known', async () => {
    await expect(M('Profile').create({ achievements: [{ icon: 'rocket', title: 'x' }] })).rejects.toThrow();
  });
});

describe('SiteSettings', () => {
  test('hiddenPages only accepts hideable paths (Home cannot be hidden)', async () => {
    await expect(M('SiteSettings').create({ navbar: { hiddenPages: ['/'] } })).rejects.toThrow();
    await expect(M('SiteSettings').create({ navbar: { hiddenPages: ['/admin'] } })).rejects.toThrow();
    await expect(M('SiteSettings').create({ navbar: { hiddenPages: ['/skills', '/projects'] } })).resolves.toBeTruthy();
  });

  test('duplicate seo page paths and bad paths rejected', async () => {
    await expect(M('SiteSettings').create({ pages: [{ path: '/a' }, { path: '/a' }] })).rejects.toThrow(/Duplicate/);
    await expect(M('SiteSettings').create({ pages: [{ path: 'no-slash' }] })).rejects.toThrow();
  });
});

describe('Skills', () => {
  test('skill name unique per category only', async () => {
    const a = await M('SkillCategory').create({ name: 'A' });
    const b = await M('SkillCategory').create({ name: 'B' });
    await M('Skill').create({ name: 'React', category: a._id });
    await expect(M('Skill').create({ name: 'React', category: a._id })).rejects.toMatchObject({ code: 11000 });
    await expect(M('Skill').create({ name: 'React', category: b._id })).resolves.toBeTruthy();
  });

  test('icon keys are restricted to safe characters', async () => {
    const c = await M('SkillCategory').create({ name: 'C' });
    await expect(M('Skill').create({ name: 'x', category: c._id, iconKey: '../x' })).rejects.toThrow();
  });
});

describe('Contact', () => {
  test('defaults to unread and hides ip/userAgent by default', async () => {
    await M('Contact').create({ name: 'n', email: 'A@B.CO', subject: 's', message: 'm', ipAddress: '1.1.1.1', userAgent: 'ua' });
    const found = await M('Contact').findOne().lean();
    expect(found.status).toBe('unread');
    expect(found.email).toBe('a@b.co');
    expect(found.ipAddress).toBeUndefined();
  });
});

describe('Media', () => {
  test('publicId unique, uploadedBy immutable and required', async () => {
    const m = await h.mkMedia({ publicId: 'portfolio/misc/dup' });
    await expect(h.mkMedia({ publicId: 'portfolio/misc/dup' })).rejects.toMatchObject({ code: 11000 });
    await expect(M('Media').create({ publicId: 'x', secureUrl: 'u', kind: 'image' })).rejects.toThrow();
    m.uploadedBy = 'someone';
    await m.save();
    expect((await M('Media').findById(m._id)).uploadedBy).toBe('user_admin');
  });
});
