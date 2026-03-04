const mysql = require('mysql2');
const express = require('express');
const app = express();

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'your_password',
    database: 'Cyber_Arena_DB'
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

app.listen(3000);