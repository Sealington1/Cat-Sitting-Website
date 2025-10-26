require('dotenv').config();
const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const bcrypt = require("bcrypt");
const { Pool } = require("pg");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "super-secret-cat-key",
    resave: false,
    saveUninitialized: false,
  })
);

// 🔒 Require login middleware
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login.html");
  }
  next();
}

// 🐾 Sign Up
app.post("/signup", async (req, res) => {
  const { username, password } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (username, password_hash) VALUES ($1, $2)",
      [username, hash]
    );
    res.redirect("/login.html");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error creating account. Username may already exist.");
  }
});

// 🔑 Login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
    if (result.rows.length === 0) return res.status(401).send("Invalid username or password.");

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).send("Invalid username or password.");

    req.session.userId = user.id;
    req.session.username = user.username;
    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error during login.");
  }
});

// 🐾 Book Appointment
app.post("/book", requireLogin, async (req, res) => {
  const { date, time, notes } = req.body;
  try {
    await pool.query(
      "INSERT INTO appointments (user_id, date, time, notes) VALUES ($1, $2, $3, $4)",
      [req.session.userId, date, time, notes]
    );
    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error booking appointment.");
  }
});

// ❌ Cancel appointment
app.post("/cancel/:id", requireLogin, async (req, res) => {
  const appointmentId = req.params.id;
  try {
    await pool.query("DELETE FROM appointments WHERE id = $1 AND user_id = $2", [
      appointmentId,
      req.session.userId,
    ]);
    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error canceling appointment.");
  }
});

// 🚪 Logout
app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login.html"));
});

// 🏠 Homepage
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// 📅 Dashboard: dynamically styled with CSS
app.get("/dashboard", requireLogin, async (req, res) => {
  try {
    const appointments = await pool.query(
      "SELECT * FROM appointments WHERE user_id = $1 ORDER BY date, time",
      [req.session.userId]
    );

    // Dynamic HTML with proper CSS link
    let html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Cat Sitting Dashboard</title>
      <link rel="stylesheet" href="/dashboard.css">
    </head>
    <body>
      <header>
        <h1>Welcome, ${req.session.username}!</h1>
        <nav>
          <a href="/book.html" class="btn">Book Appointment</a>
          <a href="/logout" class="btn logout">Logout</a>
        </nav>
      </header>
      <main>
        <section class="appointments">
          <h2>Your Appointments</h2>
    `;

    if (appointments.rows.length === 0) {
      html += "<p>No appointments yet. Go book one!</p>";
    } else {
      html += "<ul>";
      appointments.rows.forEach((a) => {
        html += `
          <li>
            <strong>${a.date}</strong> at ${a.time}<br>
            Notes: ${a.notes || "None"}
            <form action="/cancel/${a.id}" method="POST" style="display:inline;">
              <button type="submit" class="cancel-btn">Cancel</button>
            </form>
          </li>
        `;
      });
      html += "</ul>";
    }

    html += `
        </section>
      </main>
    </body>
    </html>
    `;

    res.send(html);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading dashboard.");
  }
});

// Start server
app.listen(PORT, () =>
  console.log(`🐱 Cat Sitting server running at http://localhost:${PORT}`)
);
