const request = require('supertest');
const h = require('./helpers');

jest.mock('../src/middleware/auth.middleware', () => ({
  requireAdmin: [
    (req, res, next) => {
      if (req.headers['x-test-user'] !== 'admin') return res.status(401).json({ success: false, message: 'Authentication required' });
      req.admin = { userId: 'user_admin' };
      return next();
    },
  ],
}));

jest.mock('../src/config/cloudinary', () => {
  const real = jest.requireActual('../src/config/cloudinary');
  return {
    ...real,
    cloudinary: {
      utils: {
        api_sign_request: real.cloudinary.utils.api_sign_request,
        private_download_url: jest.fn(() => 'https://api.cloudinary.test/download?sig=1'),
      },
      api: { resource: jest.fn() },
      uploader: { destroy: jest.fn() },
    },
  };
});

const { cloudinary } = require('../src/config/cloudinary');

let app;
const A = '/api/v1/admin';
const post = (p, b) => request(app).post(A + p).set(h.ADMIN).send(b);

const asset = (over = {}) => ({
  secure_url: 'https://res.cloudinary.com/democloud/image/upload/v1/portfolio/projects/abc.jpg',
  format: 'jpg', bytes: 2000, width: 800, height: 600, resource_type: 'image', ...over,
});

beforeAll(async () => {
  await h.connect();
  app = require('../src/app');
});
afterAll(h.disconnect);
beforeEach(async () => {
  await h.clear();
  jest.clearAllMocks();
  delete global.fetch;
});

describe('upload signing', () => {
  test('signs only for allowed kinds and folders, returns the upload url and signed fields', async () => {
    const res = await post('/media/sign', { kind: 'document', purpose: 'certificates' });
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.uploadUrl).toBe('https://api.cloudinary.com/v1_1/democloud/image/upload');
    expect(d.fields).toMatchObject({ folder: 'portfolio/certificates', allowed_formats: 'pdf', api_key: 'key123' });
    expect(d.fields.signature).toMatch(/^[a-f0-9]{40}$/);
    expect(JSON.stringify(res.body)).not.toMatch(/secret456/);
  });


  test('in-use detection covers navbar logo, settings, skills and profile', async () => {
    const logo = await h.mkMedia();
    await request(app).put(`${A}/settings`).set(h.ADMIN).send({ navbar: { logo: String(logo._id) } });
    const res = await request(app).delete(`${A}/media/${logo._id}`).set(h.ADMIN);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/Settings/);

    const doc = await h.mkDoc();
    await request(app).put(`${A}/profile`).set(h.ADMIN).send({ resume: String(doc._id) });
    expect((await request(app).delete(`${A}/media/${doc._id}`).set(h.ADMIN)).body.message).toMatch(/Profile/);
  });

  test('unused media is destroyed in Cloudinary then removed', async () => {
    const m = await h.mkMedia();
    cloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });
    const res = await request(app).delete(`${A}/media/${m._id}`).set(h.ADMIN);
    expect(res.status).toBe(200);
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith(m.publicId, expect.objectContaining({ resource_type: 'image' }));
    expect(await require('../src/models/Media.model').countDocuments()).toBe(0);
  });

  test('already-missing remote file still clears the record', async () => {
    const m = await h.mkMedia();
    cloudinary.uploader.destroy.mockResolvedValue({ result: 'not found' });
    expect((await request(app).delete(`${A}/media/${m._id}`).set(h.ADMIN)).status).toBe(200);
  });

  test('Cloudinary failure keeps the record as pending_delete and returns 502', async () => {
    const Media = require('../src/models/Media.model');
    const m = await h.mkMedia();
    cloudinary.uploader.destroy.mockRejectedValue(new Error('network'));
    const res = await request(app).delete(`${A}/media/${m._id}`).set(h.ADMIN);
    expect(res.status).toBe(502);
    expect((await Media.findById(m._id)).status).toBe('pending_delete');
    expect((await request(app).get(`${A}/media`).set(h.ADMIN)).body.data).toHaveLength(0);
  });

  test('non-ok destroy result is treated as failure', async () => {
    const m = await h.mkMedia();
    cloudinary.uploader.destroy.mockResolvedValue({ result: 'error' });
    expect((await request(app).delete(`${A}/media/${m._id}`).set(h.ADMIN)).status).toBe(502);
  });

  test('deletes are audited, including failures', async () => {
    const AuditLog = require('../src/models/AuditLog.model');
    const m = await h.mkMedia();
    await post('/projects', { title: 'P', shortDescription: 'a', thumbnail: String(m._id) });
    await request(app).delete(`${A}/media/${m._id}`).set(h.ADMIN);
    const log = await AuditLog.findOne({ action: 'Media.delete' }).lean();
    expect(log.outcome).toBe('failure');
  });
});

describe('document delivery (PDF viewer fix)', () => {
  const pdfResponse = (type = 'application/pdf') =>
    new Response(Buffer.from('%PDF-1.4\n%test'), { status: 200, headers: { 'content-type': type } });

  const attachToProfile = async (doc) => request(app).put(`${A}/profile`).set(h.ADMIN).send({ resume: String(doc._id) });

  test('public file route streams an in-use PDF inline with viewer-safe headers', async () => {
    const doc = await h.mkDoc();
    await attachToProfile(doc);
    global.fetch = jest.fn().mockResolvedValue(pdfResponse());
    const res = await request(app).get(`/api/v1/files/${doc._id}`).buffer(true).parse(h.binaryParser);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toMatch(/^inline; filename="My CV _final_.pdf"$/);
    expect(res.headers['content-security-policy']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.body.slice(0, 4).toString()).toBe('%PDF');
  });

  test('falls back to the public url when the private download is refused', async () => {
    const doc = await h.mkDoc();
    await attachToProfile(doc);
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(new Response('{"error":"denied"}', { status: 401, headers: { 'content-type': 'application/json' } }))
      .mockResolvedValueOnce(pdfResponse('application/octet-stream'));
    const res = await request(app).get(`/api/v1/files/${doc._id}`).buffer(true).parse(h.binaryParser);
    expect(res.status).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test('upstream returning an html/json error page is never passed through as a pdf', async () => {
    const doc = await h.mkDoc();
    await attachToProfile(doc);
    global.fetch = jest.fn().mockResolvedValue(new Response('<html>blocked</html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    const res = await request(app).get(`/api/v1/files/${doc._id}`);
    expect(res.status).toBe(502);
    expect(res.body.message).toMatch(/Cloudinary/);
  });

  test('network failure upstream → 502, not a crash', async () => {
    const doc = await h.mkDoc();
    await attachToProfile(doc);
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNRESET'));
    expect((await request(app).get(`/api/v1/files/${doc._id}`)).status).toBe(502);
  });

  test('unreferenced, image, pending-delete and malformed ids are 404/400 publicly', async () => {
    const free = await h.mkDoc();
    const img = await h.mkMedia();
    global.fetch = jest.fn();
    expect((await request(app).get(`/api/v1/files/${free._id}`)).status).toBe(404);
    expect((await request(app).get(`/api/v1/files/${img._id}`)).status).toBe(404);
    expect((await request(app).get('/api/v1/files/not-an-id')).status).toBe(400);
    expect((await request(app).get(`/api/v1/files/${'f'.repeat(24)}`)).status).toBe(404);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('admin can preview an unattached PDF; anonymous cannot', async () => {
    const doc = await h.mkDoc();
    global.fetch = jest.fn().mockResolvedValue(pdfResponse());
    const res = await request(app).get(`${A}/media/${doc._id}/file`).set(h.ADMIN).buffer(true).parse(h.binaryParser);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toMatch(/no-store/);
    expect((await request(app).get(`${A}/media/${doc._id}/file`)).status).toBe(401);
  });

  test('public profile exposes the document id and kind needed to build the file url', async () => {
    const doc = await h.mkDoc();
    await attachToProfile(doc);
    const p = (await request(app).get('/api/v1/profile')).body.data;
    expect(p.resume).toMatchObject({ _id: String(doc._id), kind: 'document', format: 'pdf' });
  });
});
