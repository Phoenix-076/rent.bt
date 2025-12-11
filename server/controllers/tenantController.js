const db = require('../config/database');
const { ensureNotificationsTable } = require('./notificationController');

// Ensure older databases allow the "evicted" status on rentals and applications
const ensureEvictionEnums = async (connection) => {
  await connection.query(
    'ALTER TABLE tenant_rentals MODIFY status ENUM("active","completed","evicted") DEFAULT "active"'
  );
  await connection.query(
    'ALTER TABLE rental_applications MODIFY status ENUM("pending","approved","rejected","evicted") DEFAULT "pending"'
  );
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
    // ignore if exists
  }
};

exports.applyForProperty = async (req, res) => {
  try {
    const { property_id } = req.body;
    const tenant_id = req.user.id;
    const connection = await db.getConnection();

    // Check if property exists
    const [properties] = await connection.query('SELECT * FROM properties WHERE id = ?', [property_id]);
    if (properties.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Property not found' });
    }

    // Check if already applied
    const [existing] = await connection.query(
      'SELECT * FROM rental_applications WHERE property_id = ? AND tenant_id = ?',
      [property_id, tenant_id]
    );

    if (existing.length > 0) {
      connection.release();
      return res.status(400).json({ error: 'Already applied for this property' });
    }

    const [result] = await connection.query(
      'INSERT INTO rental_applications (property_id, tenant_id) VALUES (?, ?)',
      [property_id, tenant_id]
    );

    connection.release();
    res.status(201).json({ message: 'Application submitted', applicationId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to submit application' });
  }
};

exports.getMyApplications = async (req, res) => {
  try {
    const tenant_id = req.user.id;
    const connection = await db.getConnection();

    const [applications] = await connection.query(
      'SELECT a.*, p.title, p.rent_price, p.address FROM rental_applications a JOIN properties p ON a.property_id = p.id WHERE a.tenant_id = ? ORDER BY a.application_date DESC',
      [tenant_id]
    );

    connection.release();
    res.json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

exports.getPropertyApplications = async (req, res) => {
  try {
    const { property_id } = req.params;
    const connection = await db.getConnection();

    // Check if property belongs to user
    const [properties] = await connection.query('SELECT owner_id FROM properties WHERE id = ?', [property_id]);
    if (properties.length === 0 || properties[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [applications] = await connection.query(
      'SELECT a.*, u.name, u.email, u.phone FROM rental_applications a JOIN users u ON a.tenant_id = u.id WHERE a.property_id = ? ORDER BY a.application_date DESC',
      [property_id]
    );

    connection.release();
    res.json(applications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  let connection;
  try {
    const { id } = req.params;
    const { status } = req.body;
    connection = await db.getConnection();

    // Get application details
    const [applications] = await connection.query(
      'SELECT a.*, p.owner_id FROM rental_applications a JOIN properties p ON a.property_id = p.id WHERE a.id = ?',
      [id]
    );

    if (applications.length === 0 || applications[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await connection.beginTransaction();

    if (status === 'approved') {
      const app = applications[0];
      // Create rental record with active status
      const today = new Date().toISOString().split('T')[0];

      // prevent duplicate active rentals for the same property
      const [existingRental] = await connection.query(
        'SELECT id FROM tenant_rentals WHERE property_id = ? AND status = "active" LIMIT 1',
        [app.property_id]
      );

      if (existingRental.length === 0) {
        await connection.query(
          'INSERT INTO tenant_rentals (property_id, tenant_id, application_id, rent_amount, move_in_date, status) VALUES (?, ?, ?, ?, ?, "active")',
          [app.property_id, app.tenant_id, app.id, 0, today]
        );
      }

      // mark property as unavailable/booked
      await connection.query('UPDATE properties SET is_available = 0 WHERE id = ?', [app.property_id]);

      // auto-reject other pending applications for the same property
      await connection.query(
        'UPDATE rental_applications SET status = "rejected" WHERE property_id = ? AND id != ? AND status = "pending"',
        [app.property_id, id]
      );
    }

    await connection.query('UPDATE rental_applications SET status = ? WHERE id = ?', [status, id]);
    await connection.commit();
    connection.release();

    res.json({ message: 'Application status updated' });
  } catch (error) {
    console.error(error);
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Rollback failed', rollbackErr);
      } finally {
        connection.release();
      }
    }
    res.status(500).json({ error: 'Failed to update application' });
  }
};

exports.getActiveTenants = async (req, res) => {
  try {
    const owner_id = req.user.id;
    const connection = await db.getConnection();

    const [tenants] = await connection.query(
      'SELECT DISTINCT tr.id as rental_id, u.id, u.name, u.email, u.phone, tr.property_id as property_id, p.title as property_title, p.address, tr.move_in_date FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id JOIN users u ON tr.tenant_id = u.id WHERE p.owner_id = ? AND tr.status = "active" ORDER BY tr.move_in_date DESC',
      [owner_id]
    );

    connection.release();
    res.json(tenants);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch tenants' });
  }
};

// Get tenant's active rentals
  exports.getMyRentals = async (req, res) => {
    try {
      const tenant_id = req.user.id;
      const connection = await db.getConnection();

    const [rentals] = await connection.query(
      'SELECT tr.*, p.title, p.address, p.rent_price, p.property_type, p.number_of_rooms, p.number_of_bathrooms, p.area_sqft, u.name as owner_name, u.phone as owner_phone, u.email as owner_email FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id JOIN users u ON p.owner_id = u.id WHERE tr.tenant_id = ? AND tr.status = "active" ORDER BY tr.move_in_date DESC',
      [tenant_id]
    );

    connection.release();
    res.json(rentals);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch rentals' });
  }
};

// Owner can evict/revoke a tenant rental (immediate move-out)
exports.evictTenantRental = async (req, res) => {
  let connection;
  try {
    const { rentalId } = req.params;
    connection = await db.getConnection();
    await ensureNotificationsTable(connection);
    await ensureEvictionEnums(connection);

    const [rentals] = await connection.query(
      'SELECT tr.*, p.owner_id FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE tr.id = ?',
      [rentalId]
    );

    if (rentals.length === 0 || rentals[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await connection.beginTransaction();

    await connection.query(
      'UPDATE tenant_rentals SET status = "evicted", move_out_date = CURDATE() WHERE id = ?',
      [rentalId]
    );

    await connection.query('UPDATE properties SET is_available = 1 WHERE id = ?', [rentals[0].property_id]);
    await connection.query('UPDATE rental_applications SET status = "evicted" WHERE id = ?', [rentals[0].application_id]);

    await connection.query(
      'INSERT INTO eviction_notices (rental_id, tenant_id, property_id, message, status) VALUES (?, ?, ?, ?, "issued")',
      [rentalId, rentals[0].tenant_id, rentals[0].property_id, 'Eviction notice issued by owner. Please vacate as instructed.']
    );

    await connection.commit();
    connection.release();

    res.json({ message: 'Eviction notice sent and rental closed' });
  } catch (error) {
    console.error(error);
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Rollback failed', rollbackErr);
      } finally {
        connection.release();
      }
    }
    res.status(500).json({ error: 'Failed to evict tenant' });
  }
};

// Tenant requests move-out with 2-month notice
exports.requestMoveOut = async (req, res) => {
  let connection;
  try {
    const { rentalId } = req.params;
    connection = await db.getConnection();
    await ensureNotificationsTable(connection);

    const [rentals] = await connection.query(
      'SELECT tr.*, p.owner_id, p.title as property_title FROM tenant_rentals tr JOIN properties p ON tr.property_id = p.id WHERE tr.id = ? AND tr.tenant_id = ? AND tr.status = "active"',
      [rentalId, req.user.id]
    );

    if (rentals.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Active rental not found' });
    }

    const rental = rentals[0];
    const noticeDate = new Date();
    noticeDate.setMonth(noticeDate.getMonth() + 2);
    const effectiveDate = noticeDate.toISOString().split('T')[0];

    await connection.beginTransaction();

    await connection.query(
      'UPDATE tenant_rentals SET move_out_date = ?, status = "active" WHERE id = ?',
      [effectiveDate, rentalId]
    );

    const [existing] = await connection.query(
      'SELECT id FROM notifications WHERE type = "move_out" AND rental_id = ? LIMIT 1',
      [rentalId]
    );

    if (existing.length === 0) {
      await connection.query(
        'INSERT INTO notifications (owner_id, tenant_id, property_id, rental_id, type, title, message, action_date) VALUES (?, ?, ?, ?, "move_out", ?, ?, ?)',
        [
          rental.owner_id,
          rental.tenant_id,
          rental.property_id,
          rental.id,
          'Move-out notice',
          `Tenant plans to move out from ${rental.property_title} on ${effectiveDate}`,
          effectiveDate,
        ]
      );
    }

    await connection.commit();
    connection.release();

    res.json({ message: `Move-out notice sent. Effective date: ${effectiveDate}` });
  } catch (error) {
    console.error(error);
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Rollback failed', rollbackErr);
      } finally {
        connection.release();
      }
    }
    res.status(500).json({ error: 'Failed to send move-out notice' });
  }
};

// Get eviction notices for current tenant
exports.getMyEvictions = async (req, res) => {
  try {
    const connection = await db.getConnection();
    await ensureNotificationsTable(connection);
    const [rows] = await connection.query(
      'SELECT en.*, p.title as property_title FROM eviction_notices en JOIN properties p ON en.property_id = p.id WHERE en.tenant_id = ? ORDER BY en.created_at DESC',
      [req.user.id]
    );
    connection.release();
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch eviction notices' });
  }
};

// Tenant appeal an eviction notice
exports.appealEviction = async (req, res) => {
  try {
    const { noticeId } = req.params;
    const { message } = req.body;
    const connection = await db.getConnection();
    await ensureNotificationsTable(connection);
    await ensureEvictionEnums(connection);
    const [rows] = await connection.query(
      'SELECT * FROM eviction_notices WHERE id = ? AND tenant_id = ?',
      [noticeId, req.user.id]
    );

    if (rows.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Eviction notice not found' });
    }

    await connection.query(
      'UPDATE eviction_notices SET status = "appeal_requested", appeal_message = ? WHERE id = ?',
      [message || null, noticeId]
    );
    connection.release();

    res.json({ message: 'Appeal submitted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to submit appeal' });
  }
};
exports.respondEviction = async (req, res) => {
  let connection;
  try {
    const { noticeId } = req.params;
    const { decision } = req.body; // 'accept' or 'reject'
    connection = await db.getConnection();
    await ensureNotificationsTable(connection);
    await ensureEvictionEnums(connection);

    const [rows] = await connection.query(
      'SELECT en.*, tr.status as rental_status, tr.property_id, tr.tenant_id, tr.id as rental_id, tr.application_id FROM eviction_notices en JOIN tenant_rentals tr ON en.rental_id = tr.id JOIN properties p ON en.property_id = p.id WHERE en.id = ? AND p.owner_id = ?',
      [noticeId, req.user.id]
    );

    if (rows.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Eviction notice not found' });
    }

    const notice = rows[0];

    if (!['accept', 'reject'].includes(decision)) {
      connection.release();
      return res.status(400).json({ error: 'Decision must be accept or reject' });
    }

    await connection.beginTransaction();

    if (decision === 'accept') {
      await connection.query(
        'UPDATE eviction_notices SET status = "appeal_accepted" WHERE id = ?',
        [noticeId]
      );
      await connection.query(
        'UPDATE tenant_rentals SET status = "active", move_out_date = NULL WHERE id = ?',
        [notice.rental_id]
      );
      await connection.query(
        'UPDATE rental_applications SET status = "approved" WHERE id = ?',
        [notice.application_id]
      );
      await connection.query(
        'UPDATE properties SET is_available = 0 WHERE id = ?',
        [notice.property_id]
      );
    } else {
      await connection.query(
        'UPDATE eviction_notices SET status = "appeal_rejected" WHERE id = ?',
        [noticeId]
      );
      await connection.query(
        'UPDATE tenant_rentals SET status = "evicted" WHERE id = ?',
        [notice.rental_id]
      );
      await connection.query(
        'UPDATE rental_applications SET status = "evicted" WHERE id = ?',
        [notice.application_id]
      );
      await connection.query(
        'UPDATE properties SET is_available = 1 WHERE id = ?',
        [notice.property_id]
      );
    }

    await connection.commit();
    connection.release();
    res.json({ message: `Appeal ${decision === 'accept' ? 'accepted' : 'rejected'}` });
  } catch (error) {
    console.error(error);
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Rollback failed', rollbackErr);
      } finally {
        connection.release();
      }
    }
    res.status(500).json({ error: 'Failed to process appeal decision' });
  }
};
