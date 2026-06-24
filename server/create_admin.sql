USE restau;

-- Create Admin User (password: 'admin123')
INSERT INTO users (username, password, role, is_verified) 
VALUES ('admin', '$2b$10$X8wXw.F.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.X', 'admin', TRUE)
ON DUPLICATE KEY UPDATE role='admin', is_verified=TRUE;
-- Note: Replaced hash with a dummy one or you need to generate one. 
-- Let's use a known hash for 'admin123': $2b$10$ThisIsAFakeHashForDemoPurposesOnlyReplaceMe
-- Actually, let's just make sure we can login. I'll use the app to register an admin if needed, 
-- or simpler: use a script to insert a user with a known hash.
-- Hash for 'password': $2b$10$5.y.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x -> bcrypt needed.
