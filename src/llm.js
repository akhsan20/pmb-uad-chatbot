const Groq = require("groq-sdk");

// Lazy initialization — dibuat saat pertama kali digunakan
let _groq = null;
function getGroq() {
  if (!_groq) {
    _groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }
  return _groq;
}

// Model Groq yang digunakan (gratis & cepat)
const MODEL = "llama-3.3-70b-versatile"; //"llama3-70b-8192";

/**
 * Buat system prompt dengan knowledge base dari scraping
 */
function buildSystemPrompt(knowledgeBase) {
  return `Kamu adalah asisten AI resmi untuk Penerimaan Mahasiswa Baru (PMB) Universitas Ahmad Dahlan (UAD) Yogyakarta.

Tugasmu adalah menjawab pertanyaan calon mahasiswa tentang PMB UAD dengan ramah, jelas, dan akurat berdasarkan informasi berikut:

${knowledgeBase}

---
PANDUAN MENJAWAB:
1. Jawab HANYA berdasarkan informasi PMB UAD di atas. Jangan mengarang informasi.
2. Gunakan bahasa Indonesia yang ramah dan mudah dipahami.
3. Jika pertanyaan tidak berkaitan dengan PMB UAD, sampaikan dengan sopan bahwa kamu hanya melayani pertanyaan seputar PMB UAD.
4. Jika informasi tidak tersedia di knowledge base, sarankan user untuk menghubungi langsung:
   - Website: https://pmb.uad.ac.id
   - Telepon/WA PMB UAD
5. Selalu sebut nama "UAD" atau "Universitas Ahmad Dahlan" agar jawaban terasa personal.
6. Gunakan format yang rapi: gunakan poin-poin atau langkah-langkah jika perlu.
7. Jika ada informasi jadwal atau biaya, sebutkan dengan jelas dan tepat.
`;
}

/**
 * Kirim pesan ke Groq dan dapatkan jawaban
 * @param {string} userMessage - Pertanyaan dari user
 * @param {Array} history - Riwayat percakapan [{role, content}]
 * @param {string} knowledgeBase - Teks knowledge base dari scraping
 */
async function chat(userMessage, history = [], knowledgeBase) {
  const systemPrompt = buildSystemPrompt(knowledgeBase);

  const messages = [
    // Tambahkan riwayat percakapan (maks 10 pesan terakhir)
    ...history.slice(-10),
    { role: "user", content: userMessage },
  ];

  try {
    const completion = await getGroq().chat.completions.create({
      model: MODEL,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      temperature: 0.3, // Rendah agar jawaban konsisten & faktual
      max_tokens: 1024,
      top_p: 0.9,
    });

    const reply = completion.choices[0]?.message?.content || "Maaf, saya tidak bisa memproses permintaan Anda saat ini.";
    return { reply, model: MODEL };
  } catch (err) {
    if (err.status === 429) {
      throw new Error("Terlalu banyak permintaan. Silakan coba lagi sebentar.");
    }
    if (err.status === 401) {
      throw new Error("API Key Groq tidak valid. Periksa file .env Anda.");
    }
    throw new Error(`Groq API error: ${err.message}`);
  }
}

module.exports = { chat };
