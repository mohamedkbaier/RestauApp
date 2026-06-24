const mysql = require('mysql2/promise');
require('dotenv').config({ path: './server/.env' });

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', // Assuming empty password based on previous context, verify if needed
    database: 'restau_db' // Verify database name from server.js
};

const updateSchema = async () => {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to database.');

        // 1. Add delivery_user_id to orders table
        try {
            await connection.query(`
                ALTER TABLE orders 
                ADD COLUMN delivery_user_id INT,
                ADD CONSTRAINT fk_delivery_user
                FOREIGN KEY (delivery_user_id) REFERENCES users(id) ON DELETE SET NULL;
            `);
            console.log('Added delivery_user_id to orders table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('delivery_user_id column already exists.');
            } else {
                console.error('Error adding column:', err);
            }
        }

        // 2. Add is_available to users table (for delivery status)
        try {
            await connection.query(`
                ALTER TABLE users 
                ADD COLUMN is_available BOOLEAN DEFAULT TRUE;
            `);
            console.log('Added is_available to users table.');
        } catch (err) {
             if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('is_available column already exists.');
            } else {
                console.error('Error adding is_available:', err);
            }
        }

    } catch (err) {
        console.error('Database connection failed:', err);
    } finally {
        if (connection) await connection.end();
    }
};

updateSchema();
