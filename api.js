const mysql = require('mysql2');
const express = require('express');
const app = express();
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'user_registration'
});
app.use(express.json());
app.post('/register', (req, res) => {
    const { username, email, password } = req.body;
    const query = 'INSERT INTO users (username, email, password, is_admin) VALUES (?, ?, ?, ?)';
    connection.query(query, [username, email, password, false], (err, results) => {
        if (err) {
            res.json({ success: false });
            return;
        }
        res.json({ success: true });
    });
});
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const query = 'SELECT * FROM users WHERE email = ?';
    connection.query(query, [email], (err, results) => {
        if (err) {
            res.json({ success: false });
            return;
        }
        
        if (results.length === 0) {
            res.json({ success: false });
            return;
        }
        
        const user = results[0];
        
        if (password === user.password) {
            res.json({ success: true });
        } else {
            res.json({ success: false });
        }
    });
});
app.listen(3000);