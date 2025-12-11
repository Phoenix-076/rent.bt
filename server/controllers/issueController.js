const db = require('../config/database');

exports.createIssue = async (req, res) => {
  try {
    const { property_id, title, description, priority, images } = req.body;
    const tenant_id = req.user.id;
    const connection = await db.getConnection();

    // Check if tenant is renting this property
    const [rentals] = await connection.query(
      'SELECT * FROM tenant_rentals WHERE property_id = ? AND tenant_id = ? AND status = "active"',
      [property_id, tenant_id]
    );

    if (rentals.length === 0) {
      connection.release();
      return res.status(403).json({ error: 'You are not renting this property' });
    }

    const [result] = await connection.query(
      'INSERT INTO issues (tenant_id, property_id, title, description, priority, images) VALUES (?, ?, ?, ?, ?, ?)',
      [tenant_id, property_id, title, description, priority || 'medium', JSON.stringify(images) || null]
    );

    connection.release();
    res.status(201).json({ message: 'Issue reported successfully', issueId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create issue' });
  }
};

exports.getMyIssues = async (req, res) => {
  try {
    const tenant_id = req.user.id;
    const connection = await db.getConnection();

    const [issues] = await connection.query(
      'SELECT i.*, p.title as property_title, p.address FROM issues i JOIN properties p ON i.property_id = p.id WHERE i.tenant_id = ? ORDER BY i.created_at DESC',
      [tenant_id]
    );

    connection.release();
    res.json(issues);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch issues' });
  }
};

exports.getIssueDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const user_role = req.user.role;
    // normalize user id type to number for safe comparison
    const user_id = Number(req.user.id);
    const connection = await db.getConnection();

    // Try joined query first (tenant + property)
    const [issues] = await connection.query(
      'SELECT i.*, p.title as property_title, p.address, p.owner_id, u.name as tenant_name, u.email as tenant_email, u.phone as tenant_phone FROM issues i JOIN properties p ON i.property_id = p.id JOIN users u ON i.tenant_id = u.id WHERE i.id = ?',
      [id]
    );

    let issue = issues[0];

    // If join returned nothing, fall back to simple lookup to avoid JOIN misses
    if (!issue) {
      console.warn(`Issue ${id} not found via joined query, trying fallback lookup`);
      const [rows] = await connection.query('SELECT * FROM issues WHERE id = ?', [id]);
      if (rows.length === 0) {
        connection.release();
        return res.status(404).json({ error: 'Issue not found' });
      }
      issue = rows[0];

      // fetch property and tenant info separately
      const [props] = await connection.query('SELECT id, title, address, owner_id FROM properties WHERE id = ?', [issue.property_id]);
      const [tenants] = await connection.query('SELECT id, name, email, phone FROM users WHERE id = ?', [issue.tenant_id]);

      issue.property_title = props[0] ? props[0].title : null;
      issue.address = props[0] ? props[0].address : null;
      issue.owner_id = props[0] ? props[0].owner_id : null;
      issue.tenant_name = tenants[0] ? tenants[0].name : null;
      issue.tenant_email = tenants[0] ? tenants[0].email : null;
      issue.tenant_phone = tenants[0] ? tenants[0].phone : null;
    }

    // Check authorization: tenant can view their own issues, homeowner can view issues on their properties
    if (user_role === 'tenant' && Number(issue.tenant_id) !== user_id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (user_role === 'houseowner' && Number(issue.owner_id) !== user_id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    connection.release();
    res.json(issue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch issue' });
  }
};

exports.getPropertyIssues = async (req, res) => {
  try {
    const { property_id } = req.params;
    const connection = await db.getConnection();

    // Check if property belongs to user
    const [properties] = await connection.query('SELECT owner_id FROM properties WHERE id = ?', [property_id]);
    if (properties.length === 0 || properties[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [issues] = await connection.query(
      'SELECT i.*, u.name as tenant_name, u.email as tenant_email, u.phone as tenant_phone FROM issues i JOIN users u ON i.tenant_id = u.id WHERE i.property_id = ? ORDER BY i.created_at DESC',
      [property_id]
    );

    connection.release();
    res.json(issues);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch issues' });
  }
};

exports.updateIssueStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const connection = await db.getConnection();

    // Get issue details
    const [issues] = await connection.query(
      'SELECT i.*, p.owner_id FROM issues i JOIN properties p ON i.property_id = p.id WHERE i.id = ?',
      [id]
    );

    if (issues.length === 0 || issues[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const resolved_date = status === 'resolved' ? new Date() : null;
    await connection.query(
      'UPDATE issues SET status = ?, resolved_date = ? WHERE id = ?',
      [status, resolved_date, id]
    );

    connection.release();
    res.json({ message: 'Issue status updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update issue' });
  }
};

exports.addIssueComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    const user_id = req.user.id;
    const connection = await db.getConnection();

    // Check if user has access to this issue
    const [issues] = await connection.query(
      'SELECT i.*, p.owner_id FROM issues i JOIN properties p ON i.property_id = p.id WHERE i.id = ?',
      [id]
    );

    if (issues.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Issue not found' });
    }

    const issue = issues[0];
    if (issue.tenant_id !== user_id && issue.owner_id !== user_id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [result] = await connection.query(
      'INSERT INTO issue_comments (issue_id, user_id, comment) VALUES (?, ?, ?)',
      [id, user_id, comment]
    );

    connection.release();
    res.status(201).json({ message: 'Comment added', commentId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

exports.getIssueComments = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await db.getConnection();

    const [comments] = await connection.query(
      'SELECT c.*, u.name, u.role FROM issue_comments c JOIN users u ON c.user_id = u.id WHERE c.issue_id = ? ORDER BY c.created_at ASC',
      [id]
    );

    connection.release();
    res.json(comments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
};
