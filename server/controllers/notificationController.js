const db = require('../config/database');

// Ensure the notifications table exists (helps existing databases without rerunning setup)
const ensureNotificationsTable = async (connection) => {
  // Eviction table is referenced across notifications; create if missing to avoid runtime errors
  await connection.query(
    `CREATE TABLE IF NOT EXISTS eviction_notices (
      id INT PRIMARY KEY AUTO_INCREMENT,
      rental_id INT NOT NULL,
      tenant_id INT NOT NULL,
      property_id INT NOT NULL,
      message TEXT,
      appeal_message TEXT,
      status ENUM('issued', 'appeal_requested', 'appeal_accepted', 'appeal_rejected', 'closed') DEFAULT 'issued',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (rental_id) REFERENCES tenant_rentals(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
    )`
  );

  // Attempt to align schema on existing databases
  try {
    await connection.query(
      'ALTER TABLE eviction_notices MODIFY status ENUM("issued","appeal_requested","appeal_accepted","appeal_rejected","closed") DEFAULT "issued"'
    );
  } catch (err) {
    // ignore if already altered
  }

  try {
    await connection.query('ALTER TABLE eviction_notices ADD COLUMN appeal_message TEXT');
  } catch (err) {
    // ignore if column exists
  }

  await connection.query(
    `CREATE TABLE IF NOT EXISTS notifications (
      id INT PRIMARY KEY AUTO_INCREMENT,
      owner_id INT NULL,
      tenant_id INT NULL,
      property_id INT NULL,
      rental_id INT NULL,
      type ENUM('general','issue','move_out','eviction') NOT NULL DEFAULT 'general',
      title VARCHAR(255) NOT NULL,
      message TEXT,
      action_date DATE NULL,
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
      FOREIGN KEY (rental_id) REFERENCES tenant_rentals(id) ON DELETE CASCADE
    )`
  );
};

const sendGeneralNotification = async (req, res) => {
  let connection;
  try {
    const { title, message } = req.body;
    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Notification message is required' });
    }

    connection = await db.getConnection();
    await ensureNotificationsTable(connection);

    const [tenants] = await connection.query(
      'SELECT tr.tenant_id, MIN(tr.id) as rental_id, MIN(tr.property_id) as property_id FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE p.owner_id = ? AND tr.status = "active" GROUP BY tr.tenant_id',
      [req.user.id]
    );

    if (tenants.length === 0) {
      connection.release();
      return res.status(400).json({ error: 'No active tenants to notify' });
    }

    const rows = tenants.map((tenant) => [
      req.user.id,
      tenant.tenant_id,
      tenant.property_id,
      tenant.rental_id,
      'general',
      title && title.trim().length > 0 ? title.trim() : 'Notification from your homeowner',
      message.trim(),
    ]);

    await connection.query(
      'INSERT INTO notifications (owner_id, tenant_id, property_id, rental_id, type, title, message) VALUES ?',
      [rows]
    );

    connection.release();
    res.json({ message: `Notification sent to ${rows.length} tenant(s)` });
  } catch (error) {
    console.error(error);
    if (connection) connection.release();
    res.status(500).json({ error: 'Failed to send notification' });
  }
};

const getTenantNotifications = async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    await ensureNotificationsTable(connection);

    const [generalRows] = await connection.query(
      'SELECT n.*, p.title as property_title FROM notifications n LEFT JOIN properties p ON n.property_id = p.id WHERE n.tenant_id = ? AND n.type != "move_out" ORDER BY n.created_at DESC',
      [req.user.id]
    );

    let [evictionRows] = await connection.query(
      'SELECT en.id, en.rental_id, en.message, en.appeal_message, en.status, en.created_at, p.title as property_title FROM eviction_notices en JOIN properties p ON en.property_id = p.id WHERE en.tenant_id = ? ORDER BY en.created_at DESC',
      [req.user.id]
    );

    // Backfill eviction notices for rentals marked evicted but missing an eviction notice row
    const existingEvictionRentalIds = new Set(evictionRows.map((row) => String(row.rental_id)));
    const [evictedRentals] = await connection.query(
      'SELECT tr.id as rental_id, tr.property_id, tr.created_at, p.title as property_title FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE tr.tenant_id = ? AND tr.status = "evicted"',
      [req.user.id]
    );

    const missing = evictedRentals.filter(
      (rental) => !existingEvictionRentalIds.has(String(rental.rental_id))
    );

    if (missing.length > 0) {
      const values = missing.map((rental) => [
        rental.rental_id,
        req.user.id,
        rental.property_id,
        'Eviction notice issued. Please vacate as instructed.',
      ]);

      await connection.query(
        'INSERT INTO eviction_notices (rental_id, tenant_id, property_id, message, status) VALUES ?',
        [values]
      );

      // Reload eviction rows to include newly inserted records
      const [freshEvictions] = await connection.query(
        'SELECT en.id, en.rental_id, en.message, en.appeal_message, en.status, en.created_at, p.title as property_title FROM eviction_notices en JOIN properties p ON en.property_id = p.id WHERE en.tenant_id = ? ORDER BY en.created_at DESC',
        [req.user.id]
      );
      evictionRows = freshEvictions;
    }

    connection.release();

    const notifications = [
      ...generalRows.map((row) => ({
        id: `general-${row.id}`,
        type: row.type || 'general',
        title: row.title || 'Notification',
        message: row.message,
        created_at: row.created_at,
        property_title: row.property_title,
        status: row.status || null,
        notice_id: null,
      })),
      ...evictionRows.map((row) => ({
        id: `eviction-${row.id}`,
        type: 'eviction',
        title: 'Eviction Notice',
        message: row.message || 'Eviction notice issued',
        appeal_message: row.appeal_message || null,
        created_at: row.created_at,
        property_title: row.property_title,
        status: row.status,
        notice_id: row.id,
      })),
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json(notifications);
  } catch (error) {
    console.error(error);
    if (connection) connection.release();
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

const getOwnerNotifications = async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    await ensureNotificationsTable(connection);

    const [issueRows] = await connection.query(
      'SELECT i.id, i.title, i.description, i.status, i.priority, i.created_at, p.title as property_title, u.name as tenant_name FROM issues i JOIN properties p ON i.property_id = p.id JOIN users u ON i.tenant_id = u.id WHERE p.owner_id = ? ORDER BY i.created_at DESC',
      [req.user.id]
    );

    const [moveOutRows] = await connection.query(
      'SELECT tr.id as rental_id, tr.move_out_date, tr.created_at, u.name as tenant_name, p.title as property_title FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id JOIN users u ON tr.tenant_id = u.id WHERE p.owner_id = ? AND tr.status = "active" AND tr.move_out_date IS NOT NULL ORDER BY tr.move_out_date DESC',
      [req.user.id]
    );

    const [ownerRows] = await connection.query(
      'SELECT n.*, p.title as property_title, u.name as tenant_name FROM notifications n LEFT JOIN properties p ON n.property_id = p.id LEFT JOIN users u ON n.tenant_id = u.id WHERE n.owner_id = ? AND n.type != "general" ORDER BY n.created_at DESC',
      [req.user.id]
    );

    connection.release();

    const moveOutIds = new Set(
      ownerRows
        .filter((row) => row.type === 'move_out')
        .map((row) => String(row.rental_id))
    );

    const [evictionRows] = await connection.query(
      'SELECT en.*, p.title as property_title, u.name as tenant_name FROM eviction_notices en JOIN properties p ON en.property_id = p.id JOIN users u ON en.tenant_id = u.id WHERE p.owner_id = ? ORDER BY en.created_at DESC',
      [req.user.id]
    );

    const notifications = [
      ...issueRows.map((row) => ({
        id: `issue-${row.id}`,
        type: 'issue',
        issue_id: row.id,
        title: row.title,
        message: row.description,
        created_at: row.created_at,
        property_title: row.property_title,
        tenant_name: row.tenant_name,
        status: row.status,
        priority: row.priority,
      })),
      ...moveOutRows
        .filter((row) => row.move_out_date && !moveOutIds.has(String(row.rental_id)))
        .map((row) => ({
          id: `moveout-${row.rental_id}`,
          type: 'move_out',
          title: 'Move-out notice',
          message: `${row.tenant_name} plans to move out.`,
          created_at: row.created_at,
          property_title: row.property_title,
          tenant_name: row.tenant_name,
          move_out_date: row.move_out_date,
        })),
      ...evictionRows.map((row) => ({
        id: `eviction-${row.id}`,
        type: 'eviction',
        title: 'Eviction Appeal',
        message: row.message,
        created_at: row.created_at,
        property_title: row.property_title,
        tenant_name: row.tenant_name,
        status: row.status,
        appeal_message: row.appeal_message,
      })),
      ...ownerRows.map((row) => ({
        id: `note-${row.id}`,
        type: row.type,
        title: row.title || 'Notification',
        message: row.message,
        created_at: row.created_at,
        property_title: row.property_title,
        tenant_name: row.tenant_name,
        move_out_date: row.action_date || null,
      })),
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json(notifications);
  } catch (error) {
    console.error(error);
    if (connection) connection.release();
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

module.exports = {
  ensureNotificationsTable,
  sendGeneralNotification,
  getTenantNotifications,
  getOwnerNotifications,
};
