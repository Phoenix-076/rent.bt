jest.mock('../config/database');
jest.mock('../controllers/notificationController', () => ({
  ensureNotificationsTable: jest.fn(),
}));

const db = require('../config/database');
const tenantController = require('../controllers/tenantController');

describe('tenantController.appealEviction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const buildRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  const mockConnection = (handlers = {}) => {
    const query = jest.fn(async (sql, params) => {
      if (handlers[sql]) return handlers[sql](params);
      // basic fallbacks for ALTERs
      if (sql.startsWith('ALTER TABLE')) return [[], []];
      if (sql.startsWith('SELECT * FROM eviction_notices')) return [[{ id: 1 }], []];
      if (sql.startsWith('UPDATE eviction_notices')) return [[], []];
      return [[], []];
    });
    const conn = {
      query,
      release: jest.fn(),
      beginTransaction: jest.fn(),
      commit: jest.fn(),
      rollback: jest.fn(),
    };
    db.getConnection.mockResolvedValueOnce(conn);
    return conn;
  };

  it('returns 404 when notice not found', async () => {
    const res = buildRes();
    mockConnection({
      'SELECT * FROM eviction_notices WHERE id = ? AND tenant_id = ?': () => [[]],
    });

    const req = { params: { noticeId: 5 }, user: { id: 9 }, body: { message: 'Please' } };
    await tenantController.appealEviction(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Eviction notice not found' });
  });

  it('updates eviction with appeal message', async () => {
    const res = buildRes();
    const conn = mockConnection({
      'SELECT * FROM eviction_notices WHERE id = ? AND tenant_id = ?': () => [[{ id: 2 }]],
      'UPDATE eviction_notices SET status = "appeal_requested", appeal_message = ? WHERE id = ?': () => [[], []],
    });

    const req = { params: { noticeId: 2 }, user: { id: 4 }, body: { message: 'Need more time' } };
    await tenantController.appealEviction(req, res);

    expect(conn.query).toHaveBeenCalledWith(
      'UPDATE eviction_notices SET status = "appeal_requested", appeal_message = ? WHERE id = ?',
      ['Need more time', 2]
    );
    expect(res.json).toHaveBeenCalledWith({ message: 'Appeal submitted' });
  });
});
