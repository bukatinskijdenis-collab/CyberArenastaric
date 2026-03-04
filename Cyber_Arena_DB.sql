CREATE DATABASE IF NOT EXISTS user_registration;
USE user_registration;
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    is_admin BOOLEAN DEFAULT 0);
CREATE INDEX idx_username ON users(username);
CREATE INDEX idx_email ON users(email);