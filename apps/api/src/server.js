const express = require("express");
const { Pool } = require("pg");
const { randomUUID } = require("node:crypto");

const app = express();
const port = process.env.PORT || 3000;
const pool = new Pool();

app.use(express.json());

app.get("/health/database", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("Database health check failed:", error);
    res.status(500).json({ status: "error", message: "Database connection failed" });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/work-requests", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        title,
        workers_required AS "workersRequired",
        location,
        TO_CHAR(work_date, 'YYYY-MM-DD') AS "workDate",
        daily_pay::float8 AS "dailyPay",
        prerequisites
      FROM work_requests
      ORDER BY created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Could not load work requests:", error);
    res.status(500).json({ error: "Could not load work requests." });
  }
});

app.post("/api/work-requests", async (req, res) => {
  const {
    title,
    workersRequired,
    location,
    workDate,
    dailyPay,
    prerequisites,
  } = req.body ?? {};

  if (
    typeof title !== "string" ||
    !title.trim() ||
    !Number.isInteger(workersRequired) ||
    workersRequired < 1 ||
    typeof location !== "string" ||
    !location.trim() ||
    typeof workDate !== "string" ||
    !workDate.trim() ||
    typeof dailyPay !== "number" ||
    !Number.isFinite(dailyPay) ||
    dailyPay <= 0 ||
    !Array.isArray(prerequisites) ||
    !prerequisites.every((item) => typeof item === "string")
  ) {
    return res.status(400).json({ error: "Please provide valid work request details." });
  }

  try {
    const result = await pool.query(
      `
        INSERT INTO work_requests (
          id,
          title,
          workers_required,
          location,
          work_date,
          daily_pay,
          prerequisites
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
          id,
          title,
          workers_required AS "workersRequired",
          location,
          TO_CHAR(work_date, 'YYYY-MM-DD') AS "workDate",
          daily_pay::float8 AS "dailyPay",
          prerequisites
      `,
      [
        randomUUID(),
        title.trim(),
        workersRequired,
        location.trim(),
        workDate.trim(),
        dailyPay,
        prerequisites,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Could not create work request:", error);
    res.status(500).json({ error: "Could not create work request." });
  }
});

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});