const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./db');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = 'your_secret_key'; // In prod, use .env

// Twilio configuration (optional)
const APP_NAME = process.env.APP_NAME || 'RestauApp';
let twilioClient = null;

if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER) {
    const twilio = require('twilio');
    twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
    );
    console.log('Twilio SMS enabled');
} else {
    console.log('Twilio not configured - SMS features disabled');
}

// Multer configuration for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only images are allowed'));
        }
    }
});

app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static('uploads')); // Serve uploaded images

// Initialize DB Tables
const initDB = async () => {
    try {
        await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('client', 'restaurant', 'admin') DEFAULT 'client',
        phone VARCHAR(20),
        is_verified BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

        // Migration for existing tables
        try { await db.query("ALTER TABLE users ADD COLUMN role ENUM('client', 'restaurant', 'admin') DEFAULT 'client'"); } catch (e) { }
        try { await db.query("ALTER TABLE users ADD COLUMN phone VARCHAR(20)"); } catch (e) { }
        try { await db.query("ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT FALSE"); } catch (e) { }
        try { await db.query("ALTER TABLE users ADD COLUMN is_available BOOLEAN DEFAULT FALSE"); } catch (e) { }

        await db.query(`
      CREATE TABLE IF NOT EXISTS dishes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        restaurant_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'Plats', -- New Column
        image_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (restaurant_id) REFERENCES users(id)
      )
    `);

        // Migration for dishes category
        try { await db.query("ALTER TABLE dishes ADD COLUMN category VARCHAR(50) NOT NULL DEFAULT 'Plats'"); } catch (e) { }

        await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        delivery_user_id INT, -- New Column
        total DECIMAL(10, 2) NOT NULL,
        status ENUM('pending', 'accepted', 'delivered') DEFAULT 'pending', -- New Column
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (delivery_user_id) REFERENCES users(id)
      )
    `);

        // Migration for orders status and delivery user
        try { await db.query("ALTER TABLE orders ADD COLUMN status ENUM('pending', 'accepted', 'delivered') DEFAULT 'pending'"); } catch (e) { }
        try { await db.query("ALTER TABLE orders ADD COLUMN delivery_user_id INT"); } catch (e) { }
        try { await db.query("ALTER TABLE orders ADD FOREIGN KEY (delivery_user_id) REFERENCES users(id)"); } catch (e) { }

        await db.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        dish_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id)
      )
    `);

        await db.query(`
      CREATE TABLE IF NOT EXISTS cards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        card_number VARCHAR(255) NOT NULL, -- In prod, store token/encrypt!
        brand VARCHAR(50),
        last4 VARCHAR(4),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

        console.log("Database tables initialized");
        seedDishes();
    } catch (err) {
        console.error("Error initializing DB:", err);
    }
};

const seedDishes = async () => {
    try {
        // Find RestoTest or creating a dummy one if verified
        const [restaurants] = await db.query("SELECT id FROM users WHERE role = 'restaurant' AND is_verified = TRUE LIMIT 1");
        if (restaurants.length > 0) {
            const restoId = restaurants[0].id;
            const [existing] = await db.query("SELECT id FROM dishes WHERE restaurant_id = ?", [restoId]);
            if (existing.length === 0) {
                const dishes = [
                    { name: "Burger Signature", description: "Bœuf Charolais, cheddar affiné, sauce maison", price: 14.50, category: "Sandwich", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60" },
                    { name: "Poke Bowl Saumon", description: "Saumon frais, avocat, mangue", price: 16.00, category: "Plats", image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60" },
                    { name: "Margerita", description: "Tomate, Mozzarella, Basilic", price: 12.00, category: "Pizza", image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&auto=format&fit=crop&q=60" },
                    { name: "Coca Cola", description: "33cl, fraîcheur pétillante", price: 3.50, category: "Boissons", image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&auto=format&fit=crop&q=60" }
                ];
                for (const dish of dishes) {
                    await db.query("INSERT INTO dishes (restaurant_id, name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?, ?)",
                        [restoId, dish.name, dish.description, dish.price, dish.category, dish.image]);
                }
                console.log("Seeded dishes for Resto ID:", restoId);
            }
        }
    } catch (err) {
        console.error("Seeding error:", err);
    }
};

initDB();

// Middleware to verify Token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// --- API Routes ---

// Register API
app.post('/api/auth/register', async (req, res) => {
    const { username, password, role, phone } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Champs requis' });

    const userRole = role || 'client';
    // Restaurants and Delivery users need verification
    const isVerified = userRole === 'client';

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            'INSERT INTO users (username, password, role, phone, is_verified) VALUES (?, ?, ?, ?, ?)',
            [username, hashedPassword, userRole, phone, isVerified]
        );
        res.status(201).json({
            message: 'Utilisateur créé',
            userId: result.insertId,
            pendingApproval: !isVerified
        });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Utilisateur déjà existant' });
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// Login API
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (users.length === 0) return res.status(401).json({ error: 'Identifiants invalides' });

        const user = users[0];
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Identifiants invalides' });

        if (!user.is_verified && (user.role === 'restaurant' || user.role === 'delivery')) {
            return res.status(403).json({ error: 'Compte en attente de validation par un administrateur.' });
        }

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '1h' });
        res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// --- Admin APIs ---

// Get Pending Users (Restaurants & Delivery)
app.get('/api/admin/pending', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    try {
        const [users] = await db.query("SELECT id, username, phone, role, created_at FROM users WHERE (role = 'restaurant' OR role = 'delivery') AND is_verified = FALSE");
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Verify Restaurant
app.post('/api/admin/verify/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    try {
        await db.query('UPDATE users SET is_verified = TRUE WHERE id = ?', [req.params.id]);
        res.json({ message: 'Compte validé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get All Restaurants (Admin)
app.get('/api/admin/restaurants', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    try {
        const [restaurants] = await db.query("SELECT id, username, phone, role, is_verified, created_at FROM users WHERE role = 'restaurant' AND is_verified = TRUE ORDER BY created_at DESC");
        res.json(restaurants);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get All Delivery Users (Admin)
app.get('/api/admin/delivery-users', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    try {
        const [users] = await db.query("SELECT id, username, phone, is_verified, is_available, created_at FROM users WHERE role = 'delivery' AND is_verified = TRUE ORDER BY created_at DESC");
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete Restaurant (Admin)
// Delete User (Admin)
app.delete('/api/admin/user/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);
    try {
        // Delete associated dishes first (if any)
        await db.query('DELETE FROM dishes WHERE restaurant_id = ?', [req.params.id]);
        // Delete user (restaurant or delivery)
        await db.query('DELETE FROM users WHERE id = ?', [req.params.id]); // Removed implicit role check to allow deleting delivery users too
        res.json({ message: 'Utilisateur supprimé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Send SMS to Restaurant (Admin)
app.post('/api/admin/send-sms', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.sendStatus(403);

    if (!twilioClient) {
        return res.status(503).json({ error: 'Service SMS non configuré. Veuillez configurer Twilio dans le fichier .env' });
    }

    const { phone, message } = req.body;

    if (!phone || !message) {
        return res.status(400).json({ error: 'Téléphone et message requis' });
    }

    try {
        const smsMessage = await twilioClient.messages.create({
            body: `[${APP_NAME}] ${message}`,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: phone
        });

        console.log('SMS sent:', smsMessage.sid);
        res.json({ message: 'SMS envoyé avec succès', sid: smsMessage.sid });
    } catch (err) {
        console.error('Twilio error:', err);
        res.status(500).json({ error: 'Erreur lors de l\'envoi du SMS: ' + err.message });
    }
});

// --- Delivery API ---

// Get Availability
app.get('/api/delivery/availability', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    try {
        const [rows] = await db.query('SELECT is_available FROM users WHERE id = ?', [req.user.id]);
        res.json({ is_available: !!rows[0].is_available });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Availability
app.post('/api/delivery/availability', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    const { is_available } = req.body;
    try {
        await db.query('UPDATE users SET is_available = ? WHERE id = ?', [is_available, req.user.id]);
        res.json({ message: 'Statut mis à jour' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Delivery Orders
app.get('/api/delivery/orders', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    try {
        const [orders] = await db.query(`
            SELECT o.id, o.total_price, o.created_at, u.username, r.username as restaurant_name 
            FROM orders o
            JOIN users u ON o.user_id = u.id
            JOIN dishes d ON o.id = (SELECT order_id FROM order_items WHERE order_id = o.id LIMIT 1) -- Simplified join
            JOIN users r ON d.restaurant_id = r.id
            WHERE o.delivery_user_id = ?
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `, [req.user.id]);
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Restaurant API (New) ---

// Add Dish (Restaurant Only)
app.post('/api/dishes', authenticateToken, async (req, res) => {
    if (req.user.role !== 'restaurant') return res.sendStatus(403);

    const { name, description, price, category, image_url } = req.body;
    if (!name || !price || !category) return res.status(400).json({ error: 'Champs requis' });

    try {
        const [result] = await db.query(
            'INSERT INTO dishes (restaurant_id, name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.id, name, description, price, category, image_url]
        );
        res.status(201).json({ message: 'Plat ajouté', id: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Dish (Restaurant Only)
app.put('/api/dishes/:id', authenticateToken, async (req, res) => {
    console.log('PUT /api/dishes/:id called with ID:', req.params.id);
    console.log('Request body:', req.body);

    if (req.user.role !== 'restaurant') return res.sendStatus(403);

    const { name, description, price, category, image_url } = req.body;
    const dishId = req.params.id;

    if (!name || !price || !category) return res.status(400).json({ error: 'Champs requis' });

    try {
        // Verify ownership
        const [existing] = await db.query('SELECT * FROM dishes WHERE id = ? AND restaurant_id = ?', [dishId, req.user.id]);
        console.log('Existing dish found:', existing.length > 0);

        if (existing.length === 0) return res.status(404).json({ error: 'Plat non trouvé ou accès refusé' });

        await db.query(
            'UPDATE dishes SET name = ?, description = ?, price = ?, category = ?, image_url = ? WHERE id = ?',
            [name, description, price, category, image_url, dishId]
        );
        console.log('Dish updated successfully');
        res.json({ message: 'Plat mis à jour' });
    } catch (err) {
        console.error('Error updating dish:', err);
        res.status(500).json({ error: err.message });
    }
});

// Delete Dish (Restaurant Only)
app.delete('/api/dishes/:id', authenticateToken, async (req, res) => {
    console.log('DELETE /api/dishes/:id called with ID:', req.params.id);

    if (req.user.role !== 'restaurant') return res.sendStatus(403);

    const dishId = req.params.id;

    try {
        // Verify ownership
        const [existing] = await db.query('SELECT * FROM dishes WHERE id = ? AND restaurant_id = ?', [dishId, req.user.id]);
        console.log('Existing dish found:', existing.length > 0);

        if (existing.length === 0) return res.status(404).json({ error: 'Plat non trouvé ou accès refusé' });

        await db.query('DELETE FROM dishes WHERE id = ?', [dishId]);
        console.log('Dish deleted successfully');
        res.json({ message: 'Plat supprimé' });
    } catch (err) {
        console.error('Error deleting dish:', err);
        res.status(500).json({ error: err.message });
    }
});

// Upload Image (Restaurant Only)
app.post('/api/upload', authenticateToken, upload.single('image'), (req, res) => {
    console.log('Upload request received');

    if (req.user.role !== 'restaurant') return res.sendStatus(403);

    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const imageUrl = `http://localhost:3000/uploads/${req.file.filename}`;
    console.log('Image uploaded:', imageUrl);
    res.json({ imageUrl });
});

// --- Public/Client APIs ---

// Get Verified Restaurants
app.get('/api/restaurants', authenticateToken, async (req, res) => {
    try {
        const [restaurants] = await db.query("SELECT id, username, phone FROM users WHERE role = 'restaurant' AND is_verified = TRUE");
        res.json(restaurants);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Available Delivery Users (Client)
app.get('/api/client/delivery-users', authenticateToken, async (req, res) => {
    try {
        const [users] = await db.query("SELECT id, username, phone FROM users WHERE role = 'delivery' AND is_verified = TRUE AND is_available = TRUE");
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Dishes for a Restaurant
app.get('/api/dishes', authenticateToken, async (req, res) => {
    const { restaurantId } = req.query;
    if (!restaurantId) return res.status(400).json({ error: 'restaurantId is required' });

    try {
        const [dishes] = await db.query("SELECT * FROM dishes WHERE restaurant_id = ?", [restaurantId]);
        res.json(dishes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Other APIs ---

// 1. Get Cards
app.get('/api/cards', authenticateToken, async (req, res) => {
    try {
        const [cards] = await db.query('SELECT id, brand, last4 FROM cards WHERE user_id = ?', [req.user.id]);
        res.json(cards);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Add Card
app.post('/api/cards', authenticateToken, async (req, res) => {
    const { cardNumber, brand } = req.body;
    const last4 = cardNumber.slice(-4);
    try {
        await db.query('INSERT INTO cards (user_id, card_number, brand, last4) VALUES (?, ?, ?, ?)',
            [req.user.id, cardNumber, brand || 'Unknown', last4]);
        res.status(201).json({ message: 'Carte ajoutée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Create Order
app.post('/api/orders', authenticateToken, async (req, res) => {
    const { items, total, deliveryUserId } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        let query = 'INSERT INTO orders (user_id, total) VALUES (?, ?)';
        let params = [req.user.id, total];

        if (deliveryUserId) {
            query = 'INSERT INTO orders (user_id, total, delivery_user_id, status) VALUES (?, ?, ?, ?)';
            params = [req.user.id, total, deliveryUserId, 'accepted'];
        }

        const [orderResult] = await connection.query(query, params);
        const orderId = orderResult.insertId;

        for (const item of items) {
            await connection.query(
                'INSERT INTO order_items (order_id, dish_name, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.name, item.quantity, item.price]
            );
        }

        await connection.commit();
        res.status(201).json({ message: 'Commande validée', orderId });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// 4. Get History
app.get('/api/orders', authenticateToken, async (req, res) => {
    try {
        const [orders] = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY date DESC', [req.user.id]);

        // Fetch items for each order
        const ordersWithItems = await Promise.all(orders.map(async (order) => {
            const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
            return { ...order, items };
        }));

        res.json(ordersWithItems);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Delivery APIs ---

// 1. Get Available Orders (limit to pending or assigned to self)
app.get('/api/delivery/orders', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    try {
        // Get orders that are pending (for anyone to take) OR accepted by this user
        // Also fetch customer info
        const [orders] = await db.query(`
            SELECT orders.*, users.username as client_name, users.phone as client_phone 
            FROM orders 
            JOIN users ON orders.user_id = users.id
            WHERE (status = 'pending') OR (status = 'accepted' AND delivery_user_id = ?) 
            ORDER BY date DESC
        `, [req.user.id]);

        // Fetch items for each order
        const ordersWithItems = await Promise.all(orders.map(async (order) => {
            const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
            return { ...order, items };
        }));

        res.json(ordersWithItems);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Accept Order
app.post('/api/delivery/accept/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    try {
        const [result] = await db.query(
            "UPDATE orders SET status = 'accepted', delivery_user_id = ? WHERE id = ? AND status = 'pending'",
            [req.user.id, req.params.id]
        );
        if (result.affectedRows === 0) return res.status(400).json({ error: 'Commande non disponible' });
        res.json({ message: 'Commande acceptée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Complete Order
app.post('/api/delivery/complete/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    try {
        const [result] = await db.query(
            "UPDATE orders SET status = 'delivered' WHERE id = ? AND delivery_user_id = ? AND status = 'accepted'",
            [req.params.id, req.user.id]
        );
        if (result.affectedRows === 0) return res.status(400).json({ error: 'Action impossible' });
        res.json({ message: 'Commande livrée' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. Get Availability
app.get('/api/delivery/availability', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    try {
        const [rows] = await db.query('SELECT is_available FROM users WHERE id = ?', [req.user.id]);
        res.json({ is_available: rows[0].is_available });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Update Availability
app.post('/api/delivery/availability', authenticateToken, async (req, res) => {
    if (req.user.role !== 'delivery') return res.sendStatus(403);
    const { is_available } = req.body;
    try {
        await db.query('UPDATE users SET is_available = ? WHERE id = ?', [is_available, req.user.id]);
        res.json({ message: 'Disponibilité mise à jour' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
