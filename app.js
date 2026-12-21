const $ = id => document.getElementById(id);
const L = { en: { nama: "Inggris", suara: "en-US" }, id: { nama: "Indonesia", suara: "id-ID" } };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const simpanan = new Map();
let src = "en", hasil = "", rec = null, urut = 0;

const tgt = () => (src === "en" ? "id" : "en");
const status = t => ($("status").textContent = t);
const perKalimat = () => document.querySelector("[name=mode]:checked").value === "kalimat";

function arah() {
  $("dari").textContent = L[src].nama;
  $("ke").textContent = L[tgt()].nama;
}

function pecahKalimat(t) {
  if (!window.Intl || !Intl.Segmenter) return [t];
  return [...new Intl.Segmenter(src, { granularity: "sentence" }).segment(t)]
    .map(x => x.segment.trim()).filter(Boolean);
}

// MyMemory membatasi 500 byte per permintaan
function potong(t) {
  const ukuran = s => new TextEncoder().encode(s).length;
  const bagian = [];
  let isi = "";
  for (const kata of t.split(/\s+/)) {
    const coba = isi ? isi + " " + kata : kata;
    if (isi && ukuran(coba) > 450) { bagian.push(isi); isi = kata; }
    else isi = coba;
  }
  if (isi) bagian.push(isi);
  return bagian;
}

// Penerjemah bawaan Chrome/Edge di laptop: tanpa server, jadi jauh lebih cepat
const mesin = {};
function siapkan() {
  const k = src + "|" + tgt();
  if (!("Translator" in self) || k in mesin) return;
  mesin[k] = null;
  Translator.create({ sourceLanguage: src, targetLanguage: tgt() })
    .then(t => (mesin[k] = t))
    .catch(() => delete mesin[k]);
}

let kata = [], kirim = 0, tunda;
function kirimSampai(n) {
  if (n <= kirim) return;
  if (perKalimat()) tambah(kata.slice(kirim, n).join(" "), true);
  kirim = n;
}
async function pratinjau() {
  const sisa = kata.slice(kirim).join(" ");
  const m = mesin[src + "|" + tgt()];
  if (!sisa || !m || !perKalimat()) return ($("pratinjau").textContent = "");
  const arti = await m.translate(sisa);
  if (sisa === kata.slice(kirim).join(" ")) $("pratinjau").textContent = arti + " …";
}

async function minta(teks) {
  const pasangan = src + "|" + tgt();
  const kunci = pasangan + teks;
  if (mesin[pasangan]) return mesin[pasangan].translate(teks);
  if (simpanan.has(kunci)) return simpanan.get(kunci);
  const url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(teks) + "&langpair=" + pasangan;
  const j = await (await fetch(url)).json();
  if (Number(j.responseStatus) !== 200 || j.quotaFinished) throw new Error("kuota");
  const arti = j.responseData.translatedText;
  simpanan.set(kunci, arti);
  return arti;
}

async function satuBlok(t) {
  const out = [];
  for (const b of potong(t)) out.push(await minta(b));
  return out.join(" ");
}

let antrean = Promise.resolve();

// Terjemahan berjalan sekaligus, tetapi ditampilkan dan dibacakan berurutan
function tambah(asal, bacakan) {
  const n = urut;
  const d = document.createElement("div");
  if (perKalimat()) {
    const s = document.createElement("small");
    s.textContent = asal;
    d.append(s);
  }
  const t = document.createElement("span");
  t.textContent = "…";
  d.append(t);
  $("hasil").append(d);
  const proses = satuBlok(asal).catch(() => null);
  antrean = antrean.then(async () => {
    const arti = await proses;
    if (n !== urut) return;
    if (arti === null) {
      t.textContent = "(gagal: cek internet atau kuota harian)";
      return;
    }
    t.textContent = arti;
    hasil += (hasil ? "\n" : "") + arti;
    if (bacakan) ucap(arti);
  });
}

function terjemahkan(bacakan) {
  const teks = $("teks").value.trim();
  if (!teks) return;
  urut++;
  hasil = "";
  $("hasil").replaceChildren();
  if (window.speechSynthesis) speechSynthesis.cancel();
  (perKalimat() ? pecahKalimat(teks) : teks.split(/\n+/)).forEach(x => tambah(x, bacakan));
}

function ucap(teks) {
  if (!$("voice").checked || !teks || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(teks);
  u.lang = L[tgt()].suara;
  u.rate = 1.15;
  speechSynthesis.speak(u);
}

function bersih() {
  urut++;
  clearTimeout(tunda);
  if (window.speechSynthesis) speechSynthesis.cancel();
  hasil = "";
  $("pratinjau").textContent = "";
  $("teks").value = "";
  $("hasil").replaceChildren();
  status("");
}

$("mic").onclick = () => {
  if (rec) return rec.stop();
  bersih();
  siapkan();
  kata = []; kirim = 0;
  const kunci = v => document.querySelectorAll("#tukar, #terjemah").forEach(x => (x.disabled = v));
  let gagal = "";
  rec = new SR();
  rec.lang = L[src].suara;
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = e => {
    const hasilSuara = [...e.results];
    const hitung = r => r[0].transcript.split(/\s+/).filter(Boolean);
    kata = hasilSuara.flatMap(hitung);
    $("teks").value = kata.join(" ");
    let final = 0;
    for (const r of hasilSuara) {
      if (!r.isFinal) break;
      final += hitung(r).length;
    }
    clearTimeout(tunda);
    if (!perKalimat()) { kirim = kata.length; return; }
    kirimSampai(final);
    // bicara panjang tanpa jeda: potong tiap beberapa kata
    if (kata.length - kirim >= 10) kirimSampai(kata.length - 3);
    // jangan menunggu browser: diam 0,8 detik langsung diterjemahkan
    tunda = setTimeout(() => { kirimSampai(kata.length); pratinjau(); }, 800);
    pratinjau();
  };
  rec.onerror = e => (gagal = "Mikrofon bermasalah: " + e.error);
  rec.onend = () => {
    rec = null;
    clearTimeout(tunda);
    kirimSampai(kata.length);
    $("pratinjau").textContent = "";
    $("mic").textContent = "Bicara";
    $("mic").classList.remove("on");
    kunci(false);
    status(gagal);
    if (!perKalimat()) terjemahkan(true);
  };
  rec.start();
  $("mic").textContent = "Selesai";
  $("mic").classList.add("on");
  kunci(true);
  status("Mendengarkan…");
};

$("tukar").onclick = () => { src = tgt(); bersih(); arah(); };
$("terjemah").onclick = () => { siapkan(); terjemahkan(true); };
$("dengar").onclick = () => {
  if (window.speechSynthesis) speechSynthesis.cancel();
  ucap(hasil);
};
$("voice").onchange = () => {
  $("dengar").hidden = !$("voice").checked;
  if (!$("voice").checked && window.speechSynthesis) speechSynthesis.cancel();
};
document.querySelectorAll("[name=mode]").forEach(x => (x.onchange = () => {
  if (rec && !perKalimat()) { urut++; hasil = ""; $("hasil").replaceChildren(); }
  else terjemahkan(false);
}));

arah();
if (!SR) {
  $("mic").disabled = true;
  status("Browser ini belum mendukung pengenalan suara. Silakan ketik.");
}
