const express = require("express");
const { Pool } = require("pg");
const { randomUUID } = require("node:crypto");

const app = express();
const port = process.env.PORT || 3000;
const pool = new Pool();
app.use(express.json());

let workRequests = [
  {
    id: "demo-1",
    title: "Construction helpers",
    workersRequired: 4,
    location: "Sample location",
    workDate: "2026-12-30",
    dailyPay: 700,
    prerequisites: ["Basic site safety"],
  },
];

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

app.get("/api/work-requests", (_req, res) => {
  res.json(workRequests);
});

app.post("/api/work-requests", (req, res) => {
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

  const newRequest = {
    id: randomUUID(),
    title: title.trim(),
    workersRequired,
    location: location.trim(),
    workDate: workDate.trim(),
    dailyPay,
    prerequisites,
  };

  workRequests.push(newRequest);
  res.status(201).json(newRequest);
});

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});