# 🎓 Chatbot PMB UAD – Universitas Ahmad Dahlan

Chatbot AI berbasis **Groq LLM** untuk menjawab pertanyaan seputar Penerimaan Mahasiswa Baru (PMB) Universitas Ahmad Dahlan Yogyakarta. Data diambil otomatis dari [pmb.uad.ac.id](https://pmb.uad.ac.id).

---

## 🚀 Cara Menjalankan

### 1. Clone / Copy proyek ini

```bash
cd pmb-uad-chatbot
```

### 2. Install dependencies

```bash
npm install
```

### 3. Dapatkan API Key Groq (GRATIS)

1. Buka https://console.groq.com
2. Daftar / login
3. Buat API key baru
4. Copy API key-nya

### 4. Setup environment

```bash
cp .env.example .env
# Edit file .env, isi GROQ_API_KEY dengan key yang sudah didapat
```

### 5. Jalankan server

```bash
# Mode produksi
npm start

# Mode development (auto-restart)
npm run dev
```

### 6. Buka browser

```
http://localhost:3000
```

Saat pertama kali dijalankan, server akan otomatis crawl data dari pmb.uad.ac.id (butuh ~10-20 detik).

---

## ⚙️ Konfigurasi (.env)

| Variabel | Default | Keterangan |
|---|---|---|
| `GROQ_API_KEY` | - | **Wajib.** API Key dari console.groq.com |
| `PORT` | `3000` | Port server |
| `SCRAPE_INTERVAL_MS` | `21600000` | Interval refresh data (default 6 jam) |
| `ADMIN_SECRET` | - | Opsional. Secret untuk endpoint /api/refresh-kb |

---

## 📡 API Endpoints

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/health` | Status server & knowledge base |
| `GET` | `/api/kb-status` | Info ukuran knowledge base |
| `POST` | `/api/chat` | Kirim pesan ke chatbot |
| `POST` | `/api/reset` | Reset riwayat percakapan |
| `POST` | `/api/refresh-kb` | Refresh data dari website PMB UAD |

### Contoh request `/api/chat`:

```json
POST /api/chat
{
  "message": "Bagaimana cara mendaftar ke UAD?",
  "sessionId": "user_123"
}
```

```json
Response:
{
  "reply": "Untuk mendaftar ke UAD...",
  "model": "llama3-70b-8192",
  "sessionId": "user_123",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

---

## 🌐 Hosting Gratis yang Direkomendasikan

### ✅ Pilihan Terbaik: **Railway.app**
- Free tier: 500 jam/bulan (cukup untuk 1 app)
- Support Node.js langsung
- Deploy via GitHub dengan 1 klik
- URL: https://railway.app

**Cara deploy di Railway:**
1. Push kode ke GitHub
2. Login ke railway.app dengan GitHub
3. New Project → Deploy from GitHub repo
4. Set environment variable `GROQ_API_KEY` di Settings → Variables
5. Railway otomatis detect Node.js dan jalankan `npm start`

### ✅ Alternatif: **Render.com**
- Free tier: web service gratis (sleep setelah 15 menit idle)
- URL: https://render.com
- Deploy: connect GitHub repo, set build command `npm install`, start command `npm start`
- Set env var `GROQ_API_KEY` di dashboard

### ✅ Alternatif: **Glitch.com**
- Gratis, langsung online tanpa setup
- URL: https://glitch.com
- Cara: New Project → Import from GitHub

### ✅ Alternatif: **Cyclic.sh**
- Free tier tanpa sleep
- URL: https://cyclic.sh

---

## 📁 Struktur Proyek

```
pmb-uad-chatbot/
├── src/
│   ├── index.js        # Server Express utama
│   ├── scraper.js      # Web scraper pmb.uad.ac.id
│   └── llm.js          # Integrasi Groq LLM
├── public/
│   └── index.html      # Antarmuka chatbot (UI)
├── .env.example        # Template environment variables
├── .gitignore
├── package.json
└── README.md
```

---

## 🛠️ Teknologi

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **LLM**: Groq API (Llama 3 70B)
- **Scraping**: Axios + Cheerio
- **Cache**: node-cache
- **Frontend**: Vanilla HTML/CSS/JS

---

## 📝 Catatan

- Data di-crawl ulang setiap 6 jam secara otomatis
- Riwayat percakapan tersimpan di server selama 30 menit per sesi
- Model Groq yang digunakan: `llama3-70b-8192` (gratis, sangat cepat)
