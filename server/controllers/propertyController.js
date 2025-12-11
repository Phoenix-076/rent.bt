const db = require('../config/database');

exports.createProperty = async (req, res) => {
  try {
    const { title, description, property_type, address, city, state, zip_code, number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount, amenities, available_from } = req.body;
    const owner_id = req.user.id;

    const connection = await db.getConnection();

    const [result] = await connection.query(
      'INSERT INTO properties (owner_id, title, description, property_type, address, city, state, zip_code, number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount, amenities, available_from) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [owner_id, title, description, property_type, address, city, state, zip_code, number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount, JSON.stringify(amenities), available_from]
    );

    connection.release();
    res.status(201).json({ message: 'Property created successfully', propertyId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create property' });
  }
};

exports.getOwnerProperties = async (req, res) => {
  try {
    const owner_id = req.user.id;
    const connection = await db.getConnection();

    const [properties] = await connection.query('SELECT * FROM properties WHERE owner_id = ? ORDER BY created_at DESC', [owner_id]);

    connection.release();
    res.json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
};

exports.getAllProperties = async (req, res) => {
  try {
    const { city, property_type, min_price, max_price } = req.query;
    const connection = await db.getConnection();

    let query = 'SELECT p.*, u.name as owner_name, u.phone as owner_phone FROM properties p JOIN users u ON p.owner_id = u.id WHERE p.is_available = true';
    const params = [];

    if (city) {
      query += ' AND p.city = ?';
      params.push(city);
    }
    if (property_type) {
      query += ' AND p.property_type = ?';
      params.push(property_type);
    }
    if (min_price) {
      query += ' AND p.rent_price >= ?';
      params.push(min_price);
    }
    if (max_price) {
      query += ' AND p.rent_price <= ?';
      params.push(max_price);
    }

    query += ' ORDER BY p.created_at DESC';

    const [properties] = await connection.query(query, params);
    connection.release();

    res.json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
};

exports.getPropertyById = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await db.getConnection();

    const [properties] = await connection.query('SELECT p.*, u.name as owner_name, u.phone as owner_phone, u.email as owner_email FROM properties p JOIN users u ON p.owner_id = u.id WHERE p.id = ?', [id]);
    connection.release();

    if (properties.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json(properties[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch property' });
  }
};

exports.updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, property_type, address, city, state, zip_code, number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount, amenities, available_from, is_available } = req.body;

    const connection = await db.getConnection();

    // Check if property belongs to user
    const [properties] = await connection.query('SELECT owner_id FROM properties WHERE id = ?', [id]);
    if (properties.length === 0 || properties[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await connection.query(
      'UPDATE properties SET title = ?, description = ?, property_type = ?, address = ?, city = ?, state = ?, zip_code = ?, number_of_rooms = ?, number_of_bathrooms = ?, area_sqft = ?, rent_price = ?, deposit_amount = ?, amenities = ?, available_from = ?, is_available = ? WHERE id = ?',
      [title, description, property_type, address, city, state, zip_code, number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount, JSON.stringify(amenities), available_from, is_available, id]
    );

    connection.release();
    res.json({ message: 'Property updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update property' });
  }
};

exports.deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await db.getConnection();

    // Check if property belongs to user
    const [properties] = await connection.query('SELECT owner_id FROM properties WHERE id = ?', [id]);
    if (properties.length === 0 || properties[0].owner_id !== req.user.id) {
      connection.release();
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await connection.query('DELETE FROM properties WHERE id = ?', [id]);
    connection.release();

    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete property' });
  }
};
