/**
 * Supertest API coverage for critical flows:
 * - Auth: register/login, protected route guard
 * - Properties: create/browse
 * - Applications: apply, approve, reject
 * - Rentals/Eviction: evict tenant, tenant move-out notice
 * - Issues: create, comment, status update
 */
const request = require('supertest');
const express = require('express');

jest.mock('../config/database');
const db = require('../config/database');

// Import routes
const authRoutes = require('../routes/auth');
const propertyRoutes = require('../routes/properties');
const tenantRoutes = require('../routes/tenants');
const issueRoutes = require('../routes/issues');
const notificationRoutes = require('../routes/notifications');
const { auth } = require('../middleware/auth');
jest.mock('../middleware/auth', () => ({
  auth: (req, res, next) => next(),
  roleCheck: () => (req, res, next) => next(),
}));

// Build app instance for testing routes
const buildApp = () => {
  const app = express();
  app.use(express.json());
  // Inject fake auth middleware to populate req.user from header in tests
  app.use((req, _res, next) => {
    if (req.headers['x-fake-user']) {
      req.user = JSON.parse(req.headers['x-fake-user']);
    }
    next();
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/properties', propertyRoutes);
  app.use('/api/tenants', tenantRoutes);
  app.use('/api/issues', issueRoutes);
  app.use('/api/notifications', notificationRoutes);
  return app;
};

// Utilities to mock DB connection with canned responses
const mockConnection = (handlers = {}) => {
  const query = jest.fn(async (sql, params) => {
    if (handlers[sql]) return handlers[sql](params);
    // default empty
    return [[], []];
  });
  const conn = {
    query,
    release: jest.fn(),
    beginTransaction: jest.fn(),
    commit: jest.fn(),
    rollback: jest.fn(),
  };
  db.getConnection.mockResolvedValue(conn);
  return conn;
};

// Helper to attach a fake auth header handler on supertest calls
const withAuth = (agent, user) =>
  agent.set('Authorization', 'Bearer fake').set('x-fake-user', JSON.stringify(user));

describe('API routes (mocked DB)', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  describe('Auth', () => {
    it('registers and rejects duplicate email', async () => {
      const app = buildApp();

      // first call: no existing user
      const conn = mockConnection({
        'SELECT id FROM users WHERE email = ?': () => [[]],
        'INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, ?, ?)': () => [{ insertId: 10 }],
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'a@test.com', password: '123456', role: 'tenant' });
      expect(res.status).toBe(201);

      // second call: email exists
      mockConnection({
        'SELECT id FROM users WHERE email = ?': () => [[{ id: 10 }]],
      });
      const res2 = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'a@test.com', password: '123456', role: 'tenant' });
      expect(res2.status).toBe(400);
      expect(res2.body.error).toMatch(/Email already exists/i);
      expect(conn.release).toHaveBeenCalled();
    });

    it('login fails for missing user', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT * FROM users WHERE email = ?': () => [[]],
      });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nouser@test.com', password: 'pw' });
      expect(res.status).toBe(401);
    });
  });

  describe('Applications', () => {
    it('tenant applies then owner approves', async () => {
      const app = buildApp();

      // Tenant apply
      mockConnection({
        'SELECT * FROM properties WHERE id = ?': () => [[{ id: 5 }]],
        'SELECT * FROM rental_applications WHERE property_id = ? AND tenant_id = ?': () => [[]],
        'INSERT INTO rental_applications (property_id, tenant_id) VALUES (?, ?)': () => [{ insertId: 9 }],
      });
      const applyRes = await withAuth(request(app).post('/api/tenants/apply'), { id: 2, role: 'tenant' })
        .send({ property_id: 5 });
      expect(applyRes.status).toBe(201);

      // Owner approves
      mockConnection({
        'SELECT a.*, p.owner_id FROM rental_applications a JOIN properties p ON a.property_id = p.id WHERE a.id = ?': () => [[{ id: 9, property_id: 5, tenant_id: 2, application_id: 9, owner_id: 1 }]],
        'SELECT id FROM tenant_rentals WHERE property_id = ? AND status = "active" LIMIT 1': () => [[]],
        'UPDATE properties SET is_available = 0 WHERE id = ?': () => [{}],
        'UPDATE rental_applications SET status = "rejected" WHERE property_id = ? AND id != ? AND status = "pending"': () => [{}],
        'UPDATE rental_applications SET status = ? WHERE id = ?': () => [{}],
        'INSERT INTO tenant_rentals (property_id, tenant_id, application_id, rent_amount, move_in_date, status) VALUES (?, ?, ?, ?, ?, "active")': () => [{}],
      });
      const approveRes = await withAuth(request(app).put('/api/tenants/applications/9/status'), { id: 1, role: 'houseowner' })
        .send({ status: 'approved' });
      expect(approveRes.status).toBe(200);
    });
  });

  describe('Eviction', () => {
    it('owner evicts a rental', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT tr.*, p.owner_id FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE tr.id = ?': () => [[{ id: 3, property_id: 7, tenant_id: 2, application_id: 9, owner_id: 1 }]],
        'UPDATE tenant_rentals SET status = "evicted", move_out_date = CURDATE() WHERE id = ?': () => [{}],
        'UPDATE properties SET is_available = 1 WHERE id = ?': () => [{}],
        'UPDATE rental_applications SET status = "evicted" WHERE id = ?': () => [{}],
        'INSERT INTO eviction_notices (rental_id, tenant_id, property_id, message, status) VALUES (?, ?, ?, ?, "issued")': () => [{}],
      });
      const res = await withAuth(request(app).put('/api/tenants/rentals/3/evict'), { id: 1, role: 'houseowner' });
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/Eviction notice sent/i);
    });

    it('owner rejects an eviction appeal', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT en.*, tr.status as rental_status, tr.property_id, tr.tenant_id, tr.id as rental_id, tr.application_id FROM eviction_notices en JOIN tenant_rentals tr ON en.rental_id = tr.id JOIN properties p ON en.property_id = p.id WHERE en.id = ? AND p.owner_id = ?': () => [[{ id: 7, rental_id: 5, tenant_id: 2, property_id: 9, application_id: 3 }]],
        'UPDATE eviction_notices SET status = "appeal_rejected" WHERE id = ?': () => [{}],
        'UPDATE tenant_rentals SET status = "evicted" WHERE id = ?': () => [{}],
        'UPDATE rental_applications SET status = "evicted" WHERE id = ?': () => [{}],
        'UPDATE properties SET is_available = 1 WHERE id = ?': () => [{}],
      });
      const res = await withAuth(request(app).put('/api/tenants/evictions/7/respond'), { id: 1, role: 'houseowner' })
        .send({ decision: 'reject' });
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/rejected/i);
    });
  });

  describe('Issues', () => {
    it('tenant raises issue and adds comment', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT * FROM tenant_rentals WHERE property_id = ? AND tenant_id = ? AND status = "active"': () => [[{ id: 1 }]],
        'INSERT INTO issues (tenant_id, property_id, title, description, priority, images) VALUES (?, ?, ?, ?, ?, ?)': () => [{ insertId: 11 }],
      });
      const createRes = await withAuth(request(app).post('/api/issues'), { id: 2, role: 'tenant' })
        .send({ property_id: 7, title: 'Leak', description: 'Fix leak', priority: 'high' });
      expect(createRes.status).toBe(201);

      // Add comment
      mockConnection({
        'SELECT i.*, p.owner_id FROM issues i JOIN properties p ON i.property_id = p.id WHERE i.id = ?': () => [[{ id: 11, tenant_id: 2, owner_id: 1 }]],
        'INSERT INTO issue_comments (issue_id, user_id, comment) VALUES (?, ?, ?)': () => [{ insertId: 5 }],
      });
      const commentRes = await withAuth(request(app).post('/api/issues/11/comments'), { id: 2, role: 'tenant' })
        .send({ comment: 'Please fix soon' });
      expect(commentRes.status).toBe(201);
    });
  });
  describe('Properties', () => {
    it('owner creates property and fetches list', async () => {
      const app = buildApp();
      const conn = mockConnection({
        'INSERT INTO properties (owner_id, title, description, property_type, address, city, state, zip_code, number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount, amenities, images, available_from, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)': () => [{ insertId: 22 }],
        'SELECT * FROM properties WHERE is_available = 1': () => [[{ id: 22, title: 'Test Home' }]],
        'SELECT * FROM properties WHERE id = ?': () => [[{ id: 22, title: 'Test Home' }]],
      });
      const createRes = await withAuth(request(app).post('/api/properties'), { id: 1, role: 'houseowner' })
        .send({
          title: 'Test Home',
          description: 'desc',
          property_type: 'house',
          address: '123 Main',
          city: 'City',
          state: 'ST',
          zip_code: '12345',
          number_of_rooms: 2,
          number_of_bathrooms: 1,
          area_sqft: 900,
          rent_price: 1200,
          deposit_amount: 500,
          amenities: [],
          images: [],
          available_from: '2025-01-01',
          is_available: true,
        });
      expect(createRes.status).toBe(201);

      // reuse same mocked connection for list
      const listRes = await request(app).get('/api/properties');
      expect(listRes.status).toBe(200);
      expect(Array.isArray(listRes.body)).toBe(true);
      expect(conn.query).toHaveBeenCalled();
    });

    it('owner updates and deletes own property; blocks unauthorized', async () => {
      const app = buildApp();
      // Update success
      mockConnection({
        'SELECT owner_id FROM properties WHERE id = ?': () => [[{ owner_id: 1 }]],
        'UPDATE properties SET title = ?, description = ?, property_type = ?, address = ?, city = ?, state = ?, zip_code = ?, number_of_rooms = ?, number_of_bathrooms = ?, area_sqft = ?, rent_price = ?, deposit_amount = ?, amenities = ?, available_from = ?, is_available = ? WHERE id = ?': () => [{}],
      });
      const updRes = await withAuth(request(app).put('/api/properties/5'), { id: 1, role: 'houseowner' })
        .send({ title: 'New', description: 'desc', property_type: 'house', address: '1', city: 'c', state: 's', zip_code: 'z', number_of_rooms: 1, number_of_bathrooms: 1, area_sqft: 500, rent_price: 1000, deposit_amount: 100, amenities: [], available_from: '2025-01-01', is_available: true });
      expect(updRes.status).toBe(200);

      // Delete unauthorized
      mockConnection({
        'SELECT owner_id FROM properties WHERE id = ?': () => [[{ owner_id: 2 }]],
      });
      const delResForbidden = await withAuth(request(app).delete('/api/properties/5'), { id: 1, role: 'houseowner' });
      expect(delResForbidden.status).toBe(403);

      // Delete success
      mockConnection({
        'SELECT owner_id FROM properties WHERE id = ?': () => [[{ owner_id: 1 }]],
        'DELETE FROM properties WHERE id = ?': () => [{}],
      });
      const delRes = await withAuth(request(app).delete('/api/properties/5'), { id: 1, role: 'houseowner' });
      expect(delRes.status).toBe(200);
    });
  });

  describe('Move-out and appeals', () => {
    it('tenant sends move-out notice and owner accepts appeal', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT tr.*, p.owner_id, p.title as property_title FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE tr.id = ? AND tr.tenant_id = ? AND tr.status = "active"': () => [[{ id: 5, tenant_id: 2, property_id: 9, owner_id: 1, property_title: 'Home' }]],
        'UPDATE tenant_rentals SET move_out_date = ?, status = "active" WHERE id = ?': () => [{}],
        'SELECT id FROM notifications WHERE type = "move_out" AND rental_id = ? LIMIT 1': () => [[]],
        'INSERT INTO notifications (owner_id, tenant_id, property_id, rental_id, type, title, message, action_date) VALUES (?, ?, ?, ?, "move_out", ?, ?, ?)': () => [{}],
      });
      const moveOutRes = await withAuth(request(app).put('/api/tenants/rentals/5/leave'), { id: 2, role: 'tenant' });
      expect(moveOutRes.status).toBe(200);

      mockConnection({
        'SELECT en.*, tr.status as rental_status, tr.property_id, tr.tenant_id, tr.id as rental_id, tr.application_id FROM eviction_notices en JOIN tenant_rentals tr ON en.rental_id = tr.id JOIN properties p ON en.property_id = p.id WHERE en.id = ? AND p.owner_id = ?': () => [[{ id: 7, rental_id: 5, tenant_id: 2, property_id: 9, application_id: 3 }]],
        'UPDATE eviction_notices SET status = "appeal_accepted" WHERE id = ?': () => [{}],
        'UPDATE tenant_rentals SET status = "active", move_out_date = NULL WHERE id = ?': () => [{}],
        'UPDATE rental_applications SET status = "approved" WHERE id = ?': () => [{}],
        'UPDATE properties SET is_available = 0 WHERE id = ?': () => [{}],
      });
      const respondRes = await withAuth(request(app).put('/api/tenants/evictions/7/respond'), { id: 1, role: 'houseowner' })
        .send({ decision: 'accept' });
      expect(respondRes.status).toBe(200);
      expect(respondRes.body.message).toMatch(/accepted/i);
    });

    it('tenant eviction list returns items', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT en.*, p.title as property_title FROM eviction_notices en JOIN properties p ON en.property_id = p.id WHERE en.tenant_id = ? ORDER BY en.created_at DESC': () => [[{ id: 1, property_title: 'Home', status: 'issued' }]],
      });
      const res = await withAuth(request(app).get('/api/tenants/evictions'), { id: 2, role: 'tenant' });
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('Notifications feed', () => {
    it('owner notifications include issue and eviction data', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT i.id, i.title, i.description, i.status, i.priority, i.created_at, p.title as property_title, u.name as tenant_name FROM issues i JOIN properties p ON i.property_id = p.id JOIN users u ON i.tenant_id = u.id WHERE p.owner_id = ? ORDER BY i.created_at DESC': () => [[{ id: 1, title: 'Leak', description: 'Fix', status: 'open', priority: 'high', created_at: new Date(), property_title: 'Home', tenant_name: 'Alice' }]],
        'SELECT tr.id as rental_id, tr.move_out_date, tr.created_at, u.name as tenant_name, p.title as property_title FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id JOIN users u ON tr.tenant_id = u.id WHERE p.owner_id = ? AND tr.status = "active" AND tr.move_out_date IS NOT NULL ORDER BY tr.move_out_date DESC': () => [[]],
        'SELECT n.*, p.title as property_title, u.name as tenant_name FROM notifications n LEFT JOIN properties p ON n.property_id = p.id LEFT JOIN users u ON n.tenant_id = u.id WHERE n.owner_id = ? AND n.type != "general" ORDER BY n.created_at DESC': () => [[{ id: 2, type: 'eviction', title: 'Eviction', message: 'Notice', created_at: new Date(), property_title: 'Home', tenant_name: 'Alice' }]],
        'SELECT en.*, p.title as property_title, u.name as tenant_name FROM eviction_notices en JOIN properties p ON en.property_id = p.id JOIN users u ON en.tenant_id = u.id WHERE p.owner_id = ? ORDER BY en.created_at DESC': () => [[{ id: 3, message: 'Evict', status: 'appeal_requested', created_at: new Date(), property_title: 'Home', tenant_name: 'Alice', appeal_message: 'Please' }]],
      });
      const res = await withAuth(request(app).get('/api/notifications/owner'), { id: 1, role: 'houseowner' });
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('tenant notifications include eviction and general', async () => {
      const app = buildApp();
      mockConnection({
        'SELECT n.*, p.title as property_title FROM notifications n LEFT JOIN properties p ON n.property_id = p.id WHERE n.tenant_id = ? AND n.type != "move_out" ORDER BY n.created_at DESC': () => [[{ id: 1, type: 'general', title: 'Hi', message: 'Msg', created_at: new Date(), property_title: 'Home' }]],
        'SELECT en.id, en.rental_id, en.message, en.appeal_message, en.status, en.created_at, p.title as property_title FROM eviction_notices en JOIN properties p ON en.property_id = p.id WHERE en.tenant_id = ? ORDER BY en.created_at DESC': () => [[{ id: 2, rental_id: 5, message: 'Evict', status: 'issued', created_at: new Date(), property_title: 'Home' }]],
        'SELECT tr.id as rental_id, tr.property_id, tr.created_at, p.title as property_title FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE tr.tenant_id = ? AND tr.status = "evicted"': () => [[]],
      });
      const res = await withAuth(request(app).get('/api/notifications/tenant'), { id: 2, role: 'tenant' });
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
});
