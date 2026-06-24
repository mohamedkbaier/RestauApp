const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'restau'
};

const checkUsers = async () => {
    let connection;
    try {
        console.log('Connecting to database:', dbConfig.database);
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected successfully.');

        const [columns] = await connection.query('DESCRIBE users');
        console.log(JSON.stringify(columns, null, 2));

        const [users] = await connection.query('SELECT id, username, role, is_verified FROM users');
        console.log(JSON.stringify(users, null, 2));

    } catch (err) {
        console.error('Database error:', err.message);
    } finally {
        if (connection) await connection.end();
    }
};

checkUsers();
