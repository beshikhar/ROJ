const express = require("express");
const bcrypt = require("bcrypt");
const { randomUUID } = require("node:crypto");
const rateLimit = require("express-rate-limit");

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

module.exports = (pool) => {
  const router = express.Router();
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  });

  router.post("/register", authLimiter, async (req, res) => {
    const { email: rawEmail, password } = req.body ?? {};

    if (typeof rawEmail !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const email = rawEmail.trim().toLowerCase();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
      !validEmail ||
      email.length > 254 ||
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "Use a valid email and a password between 12 and 72 bytes.",
      });
    }

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const result = await pool.query(
        `INSERT INTO accounts (id, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, email`,
        [randomUUID(), email, passwordHash],
      );

      await regenerateSession(req);
      req.session.accountId = result.rows[0].id;
      await saveSession(req);

      res.status(201).json({ account: result.rows[0] });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({ error: "An account with that email already exists." });
      }

      console.error("Registration failed:", error);
      res.status(500).json({ error: "Could not create account." });
    }
  });

  router.post("/login", authLimiter, async (req, res) => {
    const { email: rawEmail, password } = req.body ?? {};

    if (typeof rawEmail !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const email = rawEmail.trim().toLowerCase();

    try {
      const result = await pool.query(
        "SELECT id, email, password_hash FROM accounts WHERE email = $1",
        [email],
      );
      const account = result.rows[0];

      if (
        !account ||
        Buffer.byteLength(password, "utf8") > 72 ||
        !(await bcrypt.compare(password, account.password_hash))
      ) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      await regenerateSession(req);
      req.session.accountId = account.id;
      await saveSession(req);

      res.json({ account: { id: account.id, email: account.email } });
    } catch (error) {
      console.error("Login failed:", error);
      res.status(500).json({ error: "Could not log in." });
    }
  });

  router.get("/me", async (req, res) => {
    if (!req.session.accountId) {
      return res.status(401).json({ error: "Not logged in." });
    }

    try {
      const result = await pool.query(
        "SELECT id, email FROM accounts WHERE id = $1",
        [req.session.accountId],
      );

      if (result.rowCount === 0) {
        return res.status(401).json({ error: "Not logged in." });
      }

      res.json({ account: result.rows[0] });
    } catch (error) {
      console.error("Could not load account:", error);
      res.status(500).json({ error: "Could not load account." });
    }
  });

  router.post("/logout", (req, res) => {
    req.session.destroy((error) => {
      if (error) {
        console.error("Logout failed:", error);
        return res.status(500).json({ error: "Could not log out." });
      }

      res.clearCookie("dailywork.sid", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
      res.status(204).end();
    });
  });

  return router;
};