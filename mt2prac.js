const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use((req, res, next) => {
    res.locals.center = true;
    
    next();
});

// Home route
app.get(['/', '/home'], (req, res) => {
    fs.readFile(path.join(__dirname, 'home.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading Home page');
        }
        res.send(data.replace('<body>', '<body style="display:flex; justify-content:center; align-items:center; height:100vh; margin:0;">'));
    });
});

// About route
app.get('/about', (req, res) => {
    fs.readFile(path.join(__dirname, 'about.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(
                
                500).send('Error loading About page');
        }
        res.send(data.replace('<body>', '<body style="display:flex; justify-content:center; align-items:center; height:100vh; margin:0;">'));
    });
});

// Contact route
app.get('/contact', (req, res) => {
    fs.readFile(path.join(__dirname, 'contact.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading Contact page');
        }
        res.send(data.replace('<body>', '<body style="display:flex; justify-content:center; align-items:center; height:100vh; margin:0;">'));
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});