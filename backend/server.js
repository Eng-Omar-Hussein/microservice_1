const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const { nanoid } = require('nanoid');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const client = require('prom-client');

const app = express();
const port = 3001;
const IP = '127.0.0.1';

// --- Prometheus Metrics Setup ---
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Custom counter for URLs successfully shortened
const urlsShortenedCounter = new client.Counter({
    name: 'url_shortener_urls_shortened_total',
    help: 'Total number of URLs successfully shortened',
});
register.registerMetric(urlsShortenedCounter);

// Custom counter for successful redirects
const redirectsCounter = new client.Counter({
    name: 'url_shortener_redirects_total',
    help: 'Total number of successful redirects',
});
register.registerMetric(redirectsCounter);

// Custom counter for failed lookups (404 errors)
const failedLookupsCounter = new client.Counter({
    name: 'url_shortener_failed_lookups_total',
    help: 'Total number of failed lookups (404 errors)',
});
register.registerMetric(failedLookupsCounter);

// Custom histogram to track request latency
const requestLatencyHistogram = new client.Histogram({
    name: 'url_shortener_request_latency_seconds',
    help: 'Histogram of request latency for creating links and redirecting',
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});
register.registerMetric(requestLatencyHistogram);

// --- End of Prometheus Metrics Setup ---


app.use(express.json());
app.use(cors());

// Define data directory and ensure it exists
const dataDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize SQLite database inside the data directory
const dbPath = path.resolve(dataDir, 'urls.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        db.run('CREATE TABLE IF NOT EXISTS urls (id TEXT PRIMARY KEY, long_url TEXT NOT NULL)');
    }
});

// Metrics endpoint for Prometheus
app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
});


// Endpoint to shorten a URL
app.post('/shorten', (req, res) => {
    const { longUrl } = req.body;
    if (!longUrl) {
        return res.status(400).json({ error: 'longUrl is required' });
    }

    const shortCode = nanoid(8);
    db.run('INSERT INTO urls (id, long_url) VALUES (?, ?)', [shortCode, longUrl], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Error saving to database' });
        }
        res.status(201).json({ shortUrl: `http://${IP}:${port}/${shortCode}` });
    });
});

// Endpoint to redirect to the long URL
app.get('/:shortCode', (req, res) => {
    const { shortCode } = req.params;
    db.get('SELECT long_url FROM urls WHERE id = ?', [shortCode], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Error retrieving from database' });
        }
        if (row) {
            res.redirect(row.long_url);
        } else {
            res.status(404).send('URL not found');
        }
    });
});

app.listen(port, () => {
    console.log(`Backend server listening at http://${IP}:${port}`);
});

