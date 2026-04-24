require('dotenv').config();

const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const { GoogleGenAI, Modality } = require("@google/genai");

const login = require("./routes/login")
const auth = require("./routes/auth")
const generateImage = require("./routes/generate-image");
const history = require("./routes/history")
const download = require("./routes/download")
const {authenticateToken} = require("./middleware")

const app = express();
const PORT = process.env.PORT;

// Initialize Google GenAI (correct package)
const ai = new GoogleGenAI({
  apiKey: process.env.API_KEY
});


// Middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// Create uploads directory if it doesn't exist
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// Initialize SQLite Database
const db = new sqlite3.Database("imagineai.db");

// Create tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Generated images table
  db.run(`CREATE TABLE IF NOT EXISTS generated_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    prompt TEXT NOT NULL,
    image_data TEXT NOT NULL,
    filename TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);
});

// Routes

// Serve HTML pages
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/signup", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "signup.html"));
});

app.get("/app", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "app.html"));
});

// Auth Routes
app.post("/api/signup", async (req, res) => {
  auth.Auth(req, res);
});

// login
app.post("/api/login", async (req, res) => {
  login.Login(req, res);
});

// Image Generation
app.post("/api/generate-image", authenticateToken, (req, res) => {
  generateImage.GenerateImage(req, res, db);
});

// Get user's image history metadata only (FAST)
app.get("/api/history-metadata", authenticateToken, history.History(db));

// Get individual image data (on-demand)
app.get("/api/image/:imageId", authenticateToken, (req, res) => {
  const imageId = req.params.imageId;

  db.get(
    "SELECT image_data FROM generated_images WHERE id = ? AND user_id = ?",
    [imageId, req.user.userId],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: "Database error" });
      }

      if (!row) {
        return res.status(404).json({ error: "Image not found" });
      }

      res.json({
        imageData: row.image_data,
      });
    }
  );
});

// Legacy history endpoint (for backward compatibility)
app.get("/api/history", authenticateToken, (req, res) => {
  db.all(
    "SELECT id, prompt, image_data, created_at FROM generated_images WHERE user_id = ? ORDER BY created_at DESC",
    [req.user.userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: "Database error" });
      }
      res.json(rows);
    }
  );
});

// Download image
app.get("/api/download/:imageId", authenticateToken, download.Download(db));


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
