require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const NodeCache = require("node-cache");
const { chat } = require("./llm");

const app = express();
const PORT = process.env.PORT || 3000;
const KB_FILE = path.join(__dirname, "knowledge-base.txt");

const sessionCache = new NodeCache({ stdTTL: 1800 });

let knowledgeBase = "";
let lastUpdated = null;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

app.get("/health", (req, res) => {
  res.json({ status: "ok", knowledgeBaseReady: knowledgeBase.length > 0, lastUpdated, uptime: process.uptime() });
});

app.get("/api/kb-status", (req, res) => {
  res.json({ ready: knowledgeBase.length > 0, sizeKB: (knowledgeBase.length / 1024).toFixed(1), lastUpdated });
});

app.post("/api/chat", async (req, res) => {
  const { message, sessionId } = req.body;
  if (!message || typeof message !== "string" || message.trim().length === 0)
    return res.status(400).json({ error: "Pesan tidak boleh kosong." });
  if (message.length > 1000)
    return res.status(400).json({ error: "Pesan terlalu panjang (maks 1000 karakter)." });
  if (!knowledgeBase)
    return res.status(503).json({ error: "Knowledge base belum tersedia. Pastikan file src/knowledge-base.txt ada." });

  const sid = sessionId || "default";
  let history = sessionCache.get(sid) || [];

  try {
    const { reply, model } = await chat(message.trim(), history, knowledgeBase);
    history.push({ role: "user", content: message.trim() });
    history.push({ role: "assistant", content: reply });
    if (history.length > 20) history = history.slice(-20);
    sessionCache.set(sid, history);
    res.json({ reply, model, sessionId: sid, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("[Chat Error]", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/reset", (req, res) => {
  const sid = req.body.sessionId || "default";
  sessionCache.del(sid);
  res.json({ message: "Percakapan direset.", sessionId: sid });
});

// Reload knowledge base dari file TXT tanpa restart server
app.post("/api/reload-kb", (req, res) => {
  const secret = req.headers["x-admin-secret"];
  if (process.env.ADMIN_SECRET && secret !== process.env.ADMIN_SECRET)
    return res.status(403).json({ error: "Unauthorized" });
  loadKnowledgeBase();
  res.json({ message: "Knowledge base berhasil direload.", sizeKB: (knowledgeBase.length / 1024).toFixed(1) });
});

function loadKnowledgeBase() {
  if (!fs.existsSync(KB_FILE)) {
    console.error(`[App] ERROR: File knowledge base tidak ditemukan: ${KB_FILE}`);
    console.error(`[App] Buat file tersebut dan isi dengan informasi PMB UAD.`);
    return;
  }

  try {
    knowledgeBase = fs.readFileSync(KB_FILE, "utf-8").trim();
    lastUpdated = new Date().toISOString();
    console.log(`[App] Knowledge base dimuat dari ${KB_FILE} (${(knowledgeBase.length / 1024).toFixed(1)} KB)`);
  } catch (err) {
    console.error(`[App] Gagal membaca file knowledge base: ${err.message}`);
  }
}

function startServer() {
  if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY.includes("xxx")) {
    console.error("[App] ERROR: GROQ_API_KEY belum diset di file .env");
    console.error("[App] Dapatkan API key gratis di: https://console.groq.com");
    process.exit(1);
  }

  loadKnowledgeBase();

  app.listen(PORT, () => {
    console.log(`\n✅ PMB UAD Chatbot berjalan di http://localhost:${PORT}\n`);
  });
}

startServer();
