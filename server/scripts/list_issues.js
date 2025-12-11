const db = require('../config/database');

(async () => {
  try {
    const connection = await db.getConnection();
    const [rows] = await connection.query('SELECT i.*, p.owner_id FROM issues i LEFT JOIN properties p ON i.property_id = p.id ORDER BY i.id DESC');
    console.log('Issues:');
    rows.forEach(r => {
      console.log(JSON.stringify(r));
    });
    connection.release();
  } catch (err) {
    console.error('Failed to query issues', err);
  }
})();
