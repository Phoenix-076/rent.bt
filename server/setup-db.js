const mysql = require('mysql2/promise');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));

const setupDatabase = async () => {
  try {
    console.log('\n🔧 RentHub Database Setup\n');

    // Get MySQL credentials from user
    const dbHost = await question('MySQL Host (default: localhost): ') || 'localhost';
    const dbUser = await question('MySQL User (default: root): ') || 'root';
    const dbPassword = await question('MySQL Password (default: root): ') || 'root';

    rl.close();

    console.log('\n📡 Connecting to MySQL...');

    // Create connection to MySQL without specifying a database
    const connection = await mysql.createConnection({
      host: dbHost,
      user: dbUser,
      password: dbPassword,
    });

    console.log('✅ Connected to MySQL\n');

    // Create database
    const connection2 = await mysql.createConnection({
      host: dbHost,
      user: dbUser,
      password: dbPassword,
      multipleStatements: true,
    });

    await connection2.query('CREATE DATABASE IF NOT EXISTS rent_management');
    console.log('✅ Database "rent_management" created or already exists');

    // Close first connection and create a new one with the database
    await connection.end();

    const connection3 = await mysql.createConnection({
      host: dbHost,
      user: dbUser,
      password: dbPassword,
      database: 'rent_management',
    });

    // Create tables
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('houseowner', 'tenant') NOT NULL,
        phone VARCHAR(20),
        address TEXT,
        city VARCHAR(100),
        state VARCHAR(100),
        zip_code VARCHAR(10),
        profile_image VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      // Properties table
      `CREATE TABLE IF NOT EXISTS properties (
        id INT PRIMARY KEY AUTO_INCREMENT,
        owner_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        property_type ENUM('room', 'apartment', 'flat', 'house') NOT NULL,
        address VARCHAR(255) NOT NULL,
        city VARCHAR(100),
        state VARCHAR(100),
        zip_code VARCHAR(10),
        number_of_rooms INT,
        number_of_bathrooms INT,
        area_sqft INT,
        rent_price DECIMAL(10, 2) NOT NULL,
        deposit_amount DECIMAL(10, 2),
        amenities JSON,
        images JSON,
        available_from DATE,
        is_available BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Rental Applications table
      `CREATE TABLE IF NOT EXISTS rental_applications (
        id INT PRIMARY KEY AUTO_INCREMENT,
        property_id INT NOT NULL,
        tenant_id INT NOT NULL,
        status ENUM('pending', 'approved', 'rejected', 'evicted') DEFAULT 'pending',
        application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
        FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_application (property_id, tenant_id)
      )`,

      // Tenant Rentals table
      `CREATE TABLE IF NOT EXISTS tenant_rentals (
        id INT PRIMARY KEY AUTO_INCREMENT,
        property_id INT NOT NULL,
        tenant_id INT NOT NULL,
        application_id INT,
        rent_amount DECIMAL(10, 2) NOT NULL,
        deposit_paid DECIMAL(10, 2),
        move_in_date DATE NOT NULL,
        move_out_date DATE,
        status ENUM('active', 'completed', 'evicted') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
        FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (application_id) REFERENCES rental_applications(id)
      )`,

      // Issues table
      `CREATE TABLE IF NOT EXISTS issues (
        id INT PRIMARY KEY AUTO_INCREMENT,
        tenant_id INT NOT NULL,
        property_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
        status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
        images JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        resolved_date TIMESTAMP NULL,
        FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
      )`,

      // Issue Comments table
      `CREATE TABLE IF NOT EXISTS issue_comments (
        id INT PRIMARY KEY AUTO_INCREMENT,
        issue_id INT NOT NULL,
        user_id INT NOT NULL,
        comment TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Eviction notices
      `CREATE TABLE IF NOT EXISTS eviction_notices (
        id INT PRIMARY KEY AUTO_INCREMENT,
        rental_id INT NOT NULL,
        tenant_id INT NOT NULL,
        property_id INT NOT NULL,
        message TEXT,
        status ENUM('issued', 'appeal_requested', 'closed') DEFAULT 'issued',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (rental_id) REFERENCES tenant_rentals(id) ON DELETE CASCADE,
        FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
      )`,

      // General notification inbox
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
      )`,
    ];

    console.log('\n📋 Creating tables...\n');

    for (const table of tables) {
      await connection3.query(table);
    }

    console.log('✅ All tables created successfully!');
    
    // Update .env file
    const fs = require('fs');
    const envContent = `PORT=5000
DB_HOST=${dbHost}
DB_USER=${dbUser}
DB_PASSWORD=${dbPassword}
DB_NAME=rent_management
JWT_SECRET=your_secret_key_12345_change_in_production`;

    fs.writeFileSync('.env', envContent);
    console.log('✅ .env file updated with your credentials\n');

    await connection.end();
    await connection2.end();
    await connection3.end();

    console.log('🎉 Database setup completed successfully!\n');
    console.log('Next steps:');
    console.log('1. Start the server: npm run dev');
    console.log('2. Open a new terminal and go to client folder');
    console.log('3. Run: npm install');
    console.log('4. Run: npm start\n');
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  }
};

setupDatabase();
