// Library Smart System API

//  Import required modules
const express = require('express');
const mysql = require('mysql2'); 
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcrypt');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// MySQL connection setup
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',               
    password: '1234',           
    database: 'nelson_db'      
});

//  Connect to MySQL
db.connect(err => {
    if (err) {
        console.error(' Database connection failed:', err);
        return;
    }
    console.log(' Connected to MySQL');
});

//  Middleware for role-based access control
function authorize(allowedRoles) {
    return (req, res, next) => {
        const userRole = req.headers['x-role']; // Role passed from frontend or token
        if (!allowedRoles.includes(userRole)) {
            return res.status(403).send('Access denied');
        }
        next();
    };
}

//  ROUTE: Root endpoint to confirm server is running
app.get('/', (req, res) => {
    res.send(' Library API is running');
});


//  API: Get all books
app.get('/books', (req, res) => {
    db.query('SELECT * FROM books', (err, results) => {
        if (err) return res.status(500).send('Error fetching books');
        res.json(results);
    });
});

// API: Add a new book (protected by role)
app.post('/books', authorize(['Admin', 'Librarian']), (req, res) => {
    const { title, author, genre, published_year } = req.body;
    if (!title || !author || !genre || !published_year) {
        return res.status(400).send('Missing book data');
    }

    const query = 'INSERT INTO books (title, author, genre, published_year) VALUES (?, ?, ?, ?)';
    db.query(query, [title, author, genre, published_year], (err, result) => {
        if (err) return res.status(500).send('Error adding book');
        res.send({ message: 'Book added successfully', bookId: result.insertId });
    });
});


//  API: Get all members
app.get('/members', (req, res) => {
    db.query('SELECT * FROM members', (err, results) => {
        if (err) return res.status(500).send('Error fetching members');
        res.json(results);
    });
});

//  API: Get all transactions
app.get('/transactions', (req, res) => {
    db.query('SELECT * FROM transactions', (err, results) => {
        if (err) return res.status(500).send('Error fetching transactions');
        res.json(results);
    });
});

//  API: User login
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    db.query('SELECT * FROM users WHERE username = ?', [username], (err, results) => {
        if (err) return res.status(500).send('Server error');
        if (results.length === 0) return res.status(401).send('Invalid username');

        const user = results[0];

        bcrypt.compare(password, user.password, (err, match) => {
            if (err) return res.status(500).send('Error checking password');
            if (!match) return res.status(401).send('Incorrect password');

            res.send({ message: 'Login successful', role: user.role, username: user.username });
        });
    });
});

//  Start the server
app.listen(3000, () => {
    console.log(' Server is listening on http://localhost:3000');
});