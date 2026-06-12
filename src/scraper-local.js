/**
 * scraper-local.js
 * Jalankan SEKALI dari komputer lokal Anda:
 *   node src/scraper-local.js
 * Hasilnya disimpan ke: src/knowledge-base.json
 * File itu yang dibaca oleh server saat produksi.
 */

require("dotenv").config();
const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");
const path = require("path");

const OUTPUT_FILE = path.join(__dirname, "knowledge-base.json");

const PMB_PAGES = [
  { url: "https://pmb.uad.ac.id/", label: "Halaman Utama PMB UAD" },
  { url: "https://pmb.uad.ac.id/prosedur-pendaftaran/", label: "Prosedur Pendaftaran" },
  { url: "https://pmb.uad.ac.id/jadwal-pendaftaran/", label: "Jadwal Pendaftaran" },
  { url: "https://pmb.uad.ac.id/jalur-seleksi-bebas-tes/", label: "Jalur Bebas Tes" },
  { url: "https://pmb.uad.ac.id/cbt/", label: "Jalur Tes CBT" },
  { url: "https://pmb.uad.ac.id/beasiswa/", label: "Beasiswa PMB" },
  { url: "https://pmb.uad.ac.id/seleksi-kedokteran/", label: "Seleksi Kedokteran" },
  { url: "https://pmb.uad.ac.id/fakultas-dan-program-studi/", label: "Fakultas & Program Studi S1/D4" },
  { url: "https://pmb.uad.ac.id/program-studi-profesi/", label: "Program Studi Profesi" },
  { url: "https://pmb.uad.ac.id/program-pascasarjana/", label: "Program Magister S2" },
  { url: "https://pmb.uad.ac.id/program-studi-doktor/", label: "Program Doktor S3" },
  { url: "https://pmb.uad.ac.id/pendaftaran/", label: "Biaya Pendaftaran" },
  { url: "https://pmb.uad.ac.id/biaya-kuliah/", label: "Biaya Kuliah UKT" },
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

const BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "Accept-Encoding": "gzip, deflate, br",
  "Connection": "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Cache-Control": "max-age=0",
};

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

async function scrapePage(url, label) {
  try {
    const response = await axios.get(url, {
      timeout: 20000,
      headers: {
        ...BROWSER_HEADERS,
        ...(url !== "https://pmb.uad.ac.id/" && { Referer: "https://pmb.uad.ac.id/" }),
      },
      maxRedirects: 5,
    });

    const $ = cheerio.load(response.data);
    $("script, style, nav, footer, header, .menu, .navigation, iframe, noscript").remove();
    $(".wp-block-navigation, .site-header, .site-footer").remove();

    let content = "";
    const selectors = [
      ".entry-content", ".page-content", ".wp-block-group",
      "main", "article", "#content", ".container",
    ];
    for (const sel of selectors) {
      const found = $(sel).text();
      if (found && found.trim().length > 150) { content = found; break; }
    }
    if (!content || content.trim().length < 150) content = $("body").text();

    content = content.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().substring(0, 5000);

    if (content.length > 50) {
      console.log(`  ✅ OK  — ${label}`);
      return { url, label, content };
    }
    console.log(`  ⚠️  Kosong — ${label}`);
    return null;
  } catch (err) {
    const status = err.response?.status || err.code;
    console.log(`  ❌ ${status} — ${label} (${url})`);
    return null;
  }
}

async function main() {
  console.log(`\n🔍 Scraping ${PMB_PAGES.length} halaman PMB UAD...\n`);
  const pages = [];

  for (const { url, label } of PMB_PAGES) {
    const result = await scrapePage(url, label);
    if (result) pages.push(result);
    await delay(600);
  }

  const knowledgeBase = pages
    .map((p) => `=== ${p.label} ===\nSumber: ${p.url}\n${p.content}`)
    .join("\n\n---\n\n");

  const output = {
    updatedAt: new Date().toISOString(),
    pageCount: pages.length,
    knowledgeBase,
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2), "utf-8");

  console.log(`\n✅ Selesai! ${pages.length}/${PMB_PAGES.length} halaman berhasil`);
  console.log(`📄 Disimpan ke: ${OUTPUT_FILE}`);
  console.log(`📦 Ukuran: ${(knowledgeBase.length / 1024).toFixed(1)} KB\n`);
}

main();
