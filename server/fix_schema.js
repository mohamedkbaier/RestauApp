const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'restau'
};

const fixSchema = async () => {
    let connection;
    try {
        console.log('Connecting to database:', dbConfig.database);
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected.');

        // 1. Modify the column to include 'delivery'
        await connection.query("ALTER TABLE users MODIFY COLUMN role ENUM('client', 'restaurant', 'admin', 'delivery') DEFAULT 'client'");
        console.log("Schema updated: 'delivery' added to role ENUM.");

        // 2. Fix users with empty role to be 'delivery' (assuming they were the failed registrations)
        // Note: Strict SQL mode might have inserted '' or just failed. The debug showed empty string for some.
        const [result] = await connection.query("UPDATE users SET role = 'delivery' WHERE role = ''");
        console.log(`Updated ${result.changedRows} users from empty role to 'delivery'.`);

        // Check again
        const [users] = await connection.query("SELECT id, username, role FROM users WHERE role = 'delivery'");
        console.log('Delivery users:', users);

    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        if (connection) await connection.end();
    }
};

fixSchema();
