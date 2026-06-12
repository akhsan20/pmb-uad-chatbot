const axios = require("axios");
const cheerio = require("cheerio");

// Daftar halaman PMB UAD yang akan di-crawl
const PMB_PAGES = [
  { url: "https://pmb.uad.ac.id/", label: "Halaman Utama PMB UAD" },
  { url: "https://pmb.uad.ac.id/prosedur-pendaftaran/", label: "Prosedur Pendaftaran" },
  { url: "https://pmb.uad.ac.id/jadwal-pendaftaran/", label: "Jadwal Pendaftaran" },
  { url: "https://pmb.uad.ac.id/jalur-seleksi-bebas-tes/", label: "Jalur Bebas Tes" },
  { url: "https://pmb.uad.ac.id/cbt/", label: "Jalur Tes (CBT)" },
  { url: "https://pmb.uad.ac.id/beasiswa/", label: "Beasiswa PMB" },
  { url: "https://pmb.uad.ac.id/seleksi-kedokteran/", label: "Seleksi Kedokteran" },
  { url: "https://pmb.uad.ac.id/fakultas-dan-program-studi/", label: "Fakultas & Program Studi S1/D4" },
  { url: "https://pmb.uad.ac.id/program-studi-profesi/", label: "Program Studi Profesi" },
  { url: "https://pmb.uad.ac.id/program-pascasarjana/", label: "Program Magister (S2)" },
  { url: "https://pmb.uad.ac.id/program-studi-doktor/", label: "Program Doktor (S3)" },
  { url: "https://pmb.uad.ac.id/pendaftaran/", label: "Biaya Pendaftaran" },
  { url: "https://pmb.uad.ac.id/biaya-kuliah/", label: "Biaya Kuliah / UKT" },
  { url: "https://pmb.uad.ac.id/cara-bayar/", label: "Cara Pembayaran" },
  { url: "https://pmb.uad.ac.id/prosedur-registrasi-3/", label: "Prosedur Registrasi Ulang" },
  { url: "https://pmb.uad.ac.id/berkas-registrasi-2/", label: "Berkas Registrasi" },
  { url: "https://pmb.uad.ac.id/biaya-registrasi/", label: "Biaya Registrasi" },
  { url: "https://pmb.uad.ac.id/fasilitas/", label: "Fasilitas Kampus" },
  { url: "https://pmb.uad.ac.id/frequently-asked-question/", label: "FAQ PMB UAD" },
  { url: "https://pmb.uad.ac.id/syarat-asal-sma/", label: "Syarat Asal SMA" },
  { url: "https://pmb.uad.ac.id/persyaratan-kesehatan-mata/", label: "Syarat Tidak Buta Warna" },
  { url: "https://pmb.uad.ac.id/jalur-profesi/", label: "Jalur Profesi" },
  { url: "https://pmb.uad.ac.id/program-rpl/", label: "Program RPL" },
  { url: "https://pmb.uad.ac.id/kegiatan-pra-kuliah/", label: "Kegiatan Pra Kuliah" },
  { url: "https://pmb.uad.ac.id/ketentuan-pengunduran-diri/", label: "Ketentuan Undur Diri" },
];

// Header lengkap menyerupai browser Chrome — mencegah 403 dari server
const BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "Accept-Encoding": "gzip, deflate, br",
  "Connection": "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Cache-Control": "max-age=0",
};

// Delay helper untuk jeda antar request
const delay = (ms) => new Promise((res) => setTimeout(res, ms));

/**
 * Scrape konten teks dari satu URL, dengan retry otomatis jika gagal
 */
async function scrapePage(url, label, retries = 2) {
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const response = await axios.get(url, {
        timeout: 20000,
        headers: {
          ...BROWSER_HEADERS,
          // Referer halaman sebelumnya agar lebih natural (kecuali homepage)
          ...(url !== "https://pmb.uad.ac.id/" && { "Referer": "https://pmb.uad.ac.id/" }),
        },
        maxRedirects: 5,
      });

      // Abaikan halaman yang mengembalikan status bukan 2xx
      if (response.status < 200 || response.status >= 300) {
        console.warn(`[Scraper] Status ${response.status} untuk ${url}, skip.`);
        return null;
      }

      const $ = cheerio.load(response.data);

      // Hapus elemen yang tidak relevan
      $("script, style, nav, footer, header, .menu, .navigation, .ads, iframe, noscript").remove();
      $(".wp-block-navigation, .site-header, .site-footer, .wp-block-group__inner-container").remove();

      // Ambil konten utama — coba beberapa selector umum WordPress
      let content = "";
      const mainSelectors = [
        ".entry-content",
        ".page-content",
        ".wp-block-group",
        "main .container",
        "main",
        "article",
        "#content",
        ".content-area",
        ".elementor-section",
        ".container",
      ];

      for (const selector of mainSelectors) {
        const found = $(selector).text();
        if (found && found.trim().length > 150) {
          content = found;
          break;
        }
      }

      // Fallback ke body jika selector tidak cocok
      if (!content || content.trim().length < 150) {
        content = $("body").text();
      }

      // Bersihkan whitespace berlebih
      content = content
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
        .substring(0, 4000);

      if (content.length > 50) {
        return { url, label, content, scrapedAt: new Date().toISOString() };
      }

      console.warn(`[Scraper] Konten terlalu pendek untuk ${url}, skip.`);
      return null;

    } catch (err) {
      const status = err.response?.status;

      // Jangan retry untuk 404 (halaman memang tidak ada)
      if (status === 404) {
        console.warn(`[Scraper] 404 Not Found: ${url} — halaman tidak tersedia, skip.`);
        return null;
      }

      // Untuk 403 atau error lain, coba retry dengan jeda
      if (attempt <= retries) {
        const waitMs = attempt * 1500;
        console.warn(`[Scraper] Gagal (attempt ${attempt}, status ${status || err.code}): ${url} — retry dalam ${waitMs}ms...`);
        await delay(waitMs);
      } else {
        console.warn(`[Scraper] Gagal permanen: ${url} (${status || err.message})`);
        return null;
      }
    }
  }
  return null;
}

/**
 * Scrape semua halaman PMB UAD secara berurutan (bukan parallel)
 * agar tidak dianggap DDoS oleh server
 */
async function scrapeAllPages() {
  console.log(`[Scraper] Mulai crawling ${PMB_PAGES.length} halaman PMB UAD...`);
  const startTime = Date.now();

  const pages = [];
  for (const { url, label } of PMB_PAGES) {
    const result = await scrapePage(url, label);
    if (result) pages.push(result);
    // Jeda 800ms antar request agar tidak diblokir
    await delay(800);
  }

  const knowledgeBase = pages
    .map((p) => `\n=== ${p.label} ===\nSumber: ${p.url}\n${p.content}`)
    .join("\n\n");

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(
    `[Scraper] Selesai: ${pages.length}/${PMB_PAGES.length} halaman berhasil (${elapsed}s)`
  );
  console.log(`[Scraper] Total knowledge base: ${(knowledgeBase.length / 1000).toFixed(1)} KB`);

  return {
    knowledgeBase,
    pageCount: pages.length,
    updatedAt: new Date().toISOString(),
  };
}

module.exports = { scrapeAllPages };

// Jalankan langsung jika dipanggil via CLI: node src/scraper.js
if (require.main === module) {
  scrapeAllPages().then((result) => {
    console.log("\n--- Preview 500 karakter pertama ---");
    console.log(result.knowledgeBase.substring(0, 500));
  });
}
