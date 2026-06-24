const db = require('./db');
const bcrypt = require('bcrypt');

const createAdmin = async () => {
    try {
        const password = 'admin';
        const hashedPassword = await bcrypt.hash(password, 10);
        const username = 'admin';
        const role = 'admin';

        // Insert or Update
        await db.query(`
      INSERT INTO users (username, password, role, is_verified) 
      VALUES (?, ?, ?, TRUE) 
      ON DUPLICATE KEY UPDATE 
      password = VALUES(password), 
      role = VALUES(role),
      is_verified = TRUE
    `, [username, hashedPassword, role]);

        console.log('Admin user created/updated successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Error creating admin:', err);
        process.exit(1);
    }
};

createAdmin();
