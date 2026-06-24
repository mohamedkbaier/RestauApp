const mysql = require('mysql2/promise');
require('dotenv').config({ path: './server/.env' });

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'restau_db'
};

const checkUsers = async () => {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to database.');

        const [users] = await connection.query('SELECT id, username, role, is_verified FROM users');
        console.table(users);

    } catch (err) {
        console.error('Database connection failed:', err);
    } finally {
        if (connection) await connection.end();
    }
};

checkUsers();
