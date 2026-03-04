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