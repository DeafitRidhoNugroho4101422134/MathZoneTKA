// =======================================================
// KONFIGURASI GOOGLE APPS SCRIPT (SAMAKAN DENGAN menu.js)
// =======================================================
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby97jJCSdu9C_I8UyF0KZswQGox16U-9s-e3yq2IpPKdvX6wwDlemlUDLQkHkcZoylV/exec";

const SESSION_KEY = "mathzone_session";
const LEGACY_NAME_KEY = "mathzone_asas1_siswa";
const BEST_SCORE_KEY = "mathzone_aljabar_best";
const REQUEST_TIMEOUT_MS = 9000;

const CALC_PANELS = ["operasi", "plsv", "spldv", "fungsi", "barisan"];
const calcState = {
  operasi: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  plsv: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  spldv: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  fungsi: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  barisan: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
};

let quizQuestions = [];
let quizGraded = false;
let toastTimer = null;

// =======================================================
// INISIALISASI HALAMAN
// =======================================================
document.addEventListener("DOMContentLoaded", () => {
  const sesi = ambilSesi();
  if (!sesi) {
    window.location.replace("index.html?reason=required");
    return;
  }

  tampilkanIdentitas(sesi);
  pasangEventTabs();
  pasangEventKalkulator();
  pasangEventMiniBarisan();
  pasangEventKuis();

  // Muat soal awal di semua 5 kalkulator latihan + alat bantu Un & Sn
  CALC_PANELS.forEach((panel) => muatSoalKalkulator(panel));
  jalankanAlatBarisan();

  // Muat skor terbaik lokal & buat paket pertama 20 soal kuis
  renderSkorTerbaik();
  buatPaketKuis();

  // Render rumus KaTeX awal & verifikasi sesi di latar belakang
  renderMath(document.body);
  verifikasiSesiServer(sesi);
});

window.addEventListener("load", () => {
  renderMath(document.body);
});

// =======================================================
// SESI & KONEKSI APPS SCRIPT
// =======================================================
function isUrlSiap() {
  return (
    typeof APPS_SCRIPT_URL === "string" &&
    APPS_SCRIPT_URL.startsWith("https://script.google.com/")
  );
}

function ambilSesi() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.siswa_id && data.token ? data : null;
  } catch {
    return null;
  }
}

function tampilkanIdentitas(sesi) {
  const nama = sesi.nama || "Murid";
  document.getElementById("studentAvatar").textContent = nama
    .charAt(0)
    .toUpperCase();
  document.getElementById("studentNameText").textContent = nama;
}

function setSyncState(mode, teks) {
  const el = document.getElementById("syncStatus");
  el.classList.remove("checking", "online", "offline");
  el.classList.add(mode);
  document.getElementById("syncText").textContent = teks;
}

async function kirimPost(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function verifikasiSesiServer(sesi) {
  if (!isUrlSiap()) {
    setSyncState("offline", "Mode Lokal");
    return;
  }

  setSyncState("checking", "Cek sesi...");
  try {
    const res = await kirimPost({
      action: "verify_session",
      siswa_id: sesi.siswa_id,
      token: sesi.token,
    });

    if (!res || !res.ok) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LEGACY_NAME_KEY);
      window.location.replace("index.html?reason=expired");
      return;
    }

    if (res.user && res.user.nama) {
      const updated = {
        ...sesi,
        nama: res.user.nama,
        kelas: res.user.kelas !== undefined ? res.user.kelas : sesi.kelas,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      localStorage.setItem(LEGACY_NAME_KEY, updated.nama);
      tampilkanIdentitas(updated);
    }

    setSyncState("online", "Aktif");
  } catch {
    setSyncState("offline", "Offline");
  }
}

// =======================================================
// UTILITAS MATEMATIKA & FORMATTING ALJABAR
// =======================================================
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randNonZero(min, max) {
  let v = 0;
  while (v === 0) v = randInt(min, max);
  return v;
}

function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a, b) {
  if (a === 0 || b === 0) return 0;
  return Math.abs((Math.round(a) / gcd(a, b)) * Math.round(b));
}

function factorial(n) {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function fmtID(n) {
  return new Intl.NumberFormat("id-ID").format(n);
}

function fmtRp(n) {
  return `Rp${fmtID(n)}`;
}

function fmtNumLatex(n) {
  const clean = Math.abs(n) < 1e-10 ? 0 : Number(n.toFixed(6));
  if (Number.isInteger(clean)) return fmtID(clean);
  return String(clean).replace(".", "{,}");
}

function wrapSigned(n) {
  return n < 0 ? `(${n})` : `${n}`;
}

/**
 * Format bentuk aljabar rapi tanpa "+-", "1x", "-1x", atau "+ 0".
 * Contoh: fmtPoly([{c: 2, v: "x^2"}, {c: -1, v: "x"}, {c: 5, v: ""}]) => "2x^2 - x + 5"
 */
function fmtPoly(terms) {
  let out = "";
  for (const { c, v } of terms) {
    if (c === 0) continue;
    const isFirst = out === "";
    const abs = Math.abs(c);
    const body = v === "" ? `${abs}` : abs === 1 ? `${v}` : `${abs}${v}`;
    if (isFirst) {
      out = c < 0 ? `-${body}` : body;
    } else {
      out += c < 0 ? ` - ${body}` : ` + ${body}`;
    }
  }
  return out || "0";
}

function fmtLin1(a, b, variable = "x") {
  return fmtPoly([
    { c: a, v: variable },
    { c: b, v: "" },
  ]);
}

function fmtLin2(a, b) {
  return fmtPoly([
    { c: a, v: "x" },
    { c: b, v: "y" },
  ]);
}

function fmtQuad(a, b, c) {
  return fmtPoly([
    { c: a, v: "x^2" },
    { c: b, v: "x" },
    { c: c, v: "" },
  ]);
}

function fmtIneqLatex(op) {
  if (op === "<") return "\\lt";
  if (op === "<=") return "\\le";
  if (op === ">") return "\\gt";
  return "\\ge";
}

function flipIneq(op) {
  if (op === "<") return ">";
  if (op === "<=") return ">=";
  if (op === ">") return "<";
  return "<=";
}

function parseIndoNumber(raw) {
  const s = String(raw ?? "")
    .trim()
    .replace(/\s+/g, "");
  if (!s) return null;
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    const n = Number(s.replace(/\./g, ""));
    return Number.isFinite(n) ? n : null;
  }
  const normalized = s.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function buildMcq(correctObj, distractorCandidates, fallbackFn) {
  const map = new Map();
  map.set(correctObj.key, { latex: correctObj.latex, isCorrect: true });

  for (const cand of distractorCandidates) {
    if (map.size >= 4) break;
    if (cand && cand.key !== undefined && !map.has(cand.key)) {
      map.set(cand.key, { latex: cand.latex, isCorrect: false });
    }
  }

  let guard = 0;
  while (map.size < 4 && guard < 30) {
    guard++;
    const fb = fallbackFn(guard);
    if (fb && !map.has(fb.key)) {
      map.set(fb.key, { latex: fb.latex, isCorrect: false });
    }
  }

  const shuffled = shuffle(Array.from(map.values()));
  return {
    options: shuffled.map((o) => o.latex),
    answerIndex: shuffled.findIndex((o) => o.isCorrect),
  };
}

function renderMath(target) {
  if (!target) return;
  if (typeof window.renderMathInElement === "function") {
    try {
      window.renderMathInElement(target, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
        strict: "ignore",
      });
    } catch {
      // Abaikan jika KaTeX belum selesai dimuat
    }
  }
}

function tampilkanToast(pesan, tipe = "") {
  const toast = document.getElementById("toast");
  toast.textContent = pesan;
  toast.className = "toast";
  if (tipe) toast.classList.add(`toast-${tipe}`);
  toast.hidden = false;

  requestAnimationFrame(() => toast.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      toast.hidden = true;
    }, 280);
  }, 2900);
}

// =======================================================
// NAVIGASI TAB SUBBAB
// =======================================================
function pasangEventTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => bukaTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      bukaTab(btn.dataset.goto);
      const nav = document.querySelector(".tab-nav");
      if (nav) nav.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function bukaTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const aktif = btn.dataset.tab === tabName;
    btn.classList.toggle("active", aktif);
    btn.setAttribute("aria-selected", String(aktif));
    if (aktif && window.innerWidth <= 560) {
      btn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    const aktif = panel.id === `panel-${tabName}`;
    panel.hidden = !aktif;
    panel.classList.toggle("active", aktif);
    if (aktif) renderMath(panel);
  });
}

// =======================================================
// KALKULATOR LATIHAN DINAMIS (SEMUA 5 SESI)
// =======================================================
function pasangEventKalkulator() {
  document.querySelectorAll(".mode-pills").forEach((group) => {
    const panel = group.dataset.panel;
    group.querySelectorAll(".mode-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        group
          .querySelectorAll(".mode-pill")
          .forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        calcState[panel].mode = pill.dataset.mode;
        muatSoalKalkulator(panel);
      });
    });
  });

  document.querySelectorAll("[data-action='new']").forEach((btn) => {
    btn.addEventListener("click", () => muatSoalKalkulator(btn.dataset.panel));
  });

  document.querySelectorAll("[data-action='check']").forEach((btn) => {
    btn.addEventListener("click", () => periksaKalkulator(btn.dataset.panel));
  });
}

function muatSoalKalkulator(panel) {
  const st = calcState[panel];
  st.selectedChoice = null;
  st.current = generateCalcProblem(panel, st.mode);
  st.current.scored = false;

  const qEl = document.getElementById(`calc-q-${panel}`);
  const inEl = document.getElementById(`calc-input-${panel}`);
  const fbEl = document.getElementById(`calc-fb-${panel}`);

  qEl.innerHTML = st.current.promptHtml;
  inEl.innerHTML = buildCalcInputHtml(panel, st.current.input);
  fbEl.hidden = true;
  fbEl.className = "calc-feedback";
  fbEl.innerHTML = "";

  // Event pilihan cepat
  inEl.querySelectorAll(".calc-choice-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      inEl
        .querySelectorAll(".calc-choice-btn")
        .forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      st.selectedChoice = btn.dataset.val;
    });
  });

  // Tekan Enter untuk langsung cek jawaban
  inEl.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        periksaKalkulator(panel);
      }
    });
  });

  renderMath(qEl);
  renderMath(inEl);
}

function buildCalcInputHtml(panel, spec) {
  if (spec.type === "number") {
    return `
      <div class="calc-input-row">
        ${spec.prefix ? `<span class="calc-inline-label">${spec.prefix}</span>` : ""}
        <input type="text" inputmode="decimal" class="calc-num-input" id="in-${panel}-val" placeholder="${spec.placeholder || "Jawab..."}" autocomplete="off" />
        ${spec.suffix ? `<span class="calc-inline-label">${spec.suffix}</span>` : ""}
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "linear") {
    return `
      <div class="calc-linear-row">
        <span class="calc-inline-label">\\(=\\)</span>
        <input type="text" inputmode="numeric" class="calc-num-input sm" id="in-${panel}-a" placeholder="a" autocomplete="off" aria-label="Koefisien x" />
        <span class="calc-var-label">x</span>
        <span class="calc-inline-label">+</span>
        <input type="text" inputmode="numeric" class="calc-num-input sm" id="in-${panel}-b" placeholder="b" autocomplete="off" aria-label="Konstanta" />
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "quad") {
    return `
      <div class="calc-linear-row">
        <span class="calc-inline-label">\\(=\\)</span>
        <span class="calc-var-label">x<sup>2</sup></span>
        <span class="calc-inline-label">+</span>
        <input type="text" inputmode="numeric" class="calc-num-input sm" id="in-${panel}-b" placeholder="b" autocomplete="off" aria-label="Koefisien x" />
        <span class="calc-var-label">x</span>
        <span class="calc-inline-label">+</span>
        <input type="text" inputmode="numeric" class="calc-num-input sm" id="in-${panel}-c" placeholder="c" autocomplete="off" aria-label="Konstanta" />
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "ineq") {
    return `
      <div class="calc-ineq-row">
        <span class="calc-var-label">x</span>
        <select class="calc-select" id="in-${panel}-op" aria-label="Pilih tanda pertidaksamaan">
          <option value="">?</option>
          <option value="<">&lt;</option>
          <option value="<=">&le;</option>
          <option value=">">&gt;</option>
          <option value=">=">&ge;</option>
        </select>
        <input type="text" inputmode="decimal" class="calc-num-input sm" id="in-${panel}-val" placeholder="k" autocomplete="off" aria-label="Batas nilai x" />
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "pair") {
    return `
      <div class="calc-pair-row">
        <div class="pair-field">
          <span class="calc-var-label">${spec.label1}</span>
          <span class="calc-inline-label">=</span>
          <input type="text" inputmode="decimal" class="calc-num-input" id="in-${panel}-v1" placeholder="?" autocomplete="off" aria-label="Nilai ${spec.label1}" />
        </div>
        <div class="pair-field">
          <span class="calc-var-label">${spec.label2}</span>
          <span class="calc-inline-label">=</span>
          <input type="text" inputmode="decimal" class="calc-num-input" id="in-${panel}-v2" placeholder="?" autocomplete="off" aria-label="Nilai ${spec.label2}" />
        </div>
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  return "";
}

function periksaKalkulator(panel) {
  const st = calcState[panel];
  const prob = st.current;
  if (!prob) return;

  const fbEl = document.getElementById(`calc-fb-${panel}`);
  const result = prob.check(panel, st);

  if (result.status === "empty") {
    fbEl.className = "calc-feedback warn";
    fbEl.innerHTML = result.message;
    fbEl.hidden = false;
    return;
  }

  if (!prob.scored) {
    prob.scored = true;
    st.total += 1;
    if (result.status === "ok") {
      st.correct += 1;
    }
    document.getElementById(`score-${panel}`).textContent =
      `Benar: ${st.correct} / ${st.total}`;
  }

  fbEl.className = `calc-feedback ${result.status}`;
  fbEl.innerHTML = result.message;
  fbEl.hidden = false;
  renderMath(fbEl);
}

// =======================================================
// GENERATOR SOAL KALKULATOR PER SESI
// =======================================================
function generateCalcProblem(panel, mode) {
  if (panel === "operasi") {
    const m = mode === "semua" ? pick(["sejenis", "kali", "substitusi"]) : mode;
    if (m === "sejenis") return genCalcSejenis();
    if (m === "kali") return genCalcKaliAljabar();
    return genCalcSubstitusi();
  }

  if (panel === "plsv") {
    const m =
      mode === "semua" ? pick(["plsv_dasar", "plsv_pecahan", "ptlsv"]) : mode;
    if (m === "plsv_dasar") return genCalcPlsvDasar();
    if (m === "plsv_pecahan") return genCalcPlsvPecahan();
    return genCalcPtlsv();
  }

  if (panel === "spldv") {
    const m = mode === "semua" ? pick(["cari_xy", "kombinasi"]) : mode;
    return genCalcSpldv(m);
  }

  if (panel === "fungsi") {
    const m =
      mode === "semua"
        ? pick(["nilai_fx", "prapeta", "rumus_fx", "banyak"])
        : mode;
    if (m === "nilai_fx") return genCalcNilaiFx();
    if (m === "prapeta") return genCalcPrapeta();
    if (m === "rumus_fx") return genCalcRumusFx();
    return genCalcBanyakFungsi();
  }

  // panel === "barisan"
  const m =
    mode === "semua" ? pick(["arit_un", "arit_sn", "geo_un", "geo_sn"]) : mode;
  if (m === "arit_un") return genCalcAritUn();
  if (m === "arit_sn") return genCalcAritSn();
  if (m === "geo_un") return genCalcGeoUn();
  return genCalcGeoSn();
}

// --- Sesi 1: Operasi Bentuk Aljabar ---
function genCalcSejenis() {
  const p = randInt(2, 5);
  const q = randInt(2, 4);
  const isMinus = Math.random() < 0.65;
  const s = isMinus ? -1 : 1;
  const a = randInt(1, 4);
  let c = randInt(1, 4);
  while (p * a + s * q * c === 0) c = randInt(1, 4);
  const b = randNonZero(-5, 5);
  const d = randNonZero(-5, 5);

  const ansA = p * a + s * q * c;
  const ansB = p * b + s * q * d;
  const opStr = isMinus ? "-" : "+";
  const expr = `${p}(${fmtLin1(a, b)}) ${opStr} ${q}(${fmtLin1(c, d)})`;
  const stepDist = fmtPoly([
    { c: p * a, v: "x" },
    { c: p * b, v: "" },
    { c: s * q * c, v: "x" },
    { c: s * q * d, v: "" },
  ]);

  return {
    promptHtml: `Sederhanakan bentuk aljabar berikut menjadi \\(ax + b\\):<div class="calc-expr">$$${expr}$$</div>`,
    input: {
      type: "linear",
      hint: "Isi angka koefisien x dan konstantanya (tulis tanda - jika negatif, isi 0 jika habis).",
    },
    check(panel) {
      const uA = parseIndoNumber(
        document.getElementById(`in-${panel}-a`).value,
      );
      const uB = parseIndoNumber(
        document.getElementById(`in-${panel}-b`).value,
      );
      if (uA === null || uB === null) {
        return {
          status: "empty",
          message: "Isi kotak koefisien x dan konstanta terlebih dahulu.",
        };
      }
      const explain = `$$${expr} = ${stepDist} = ${fmtLin1(ansA, ansB)}$$`;
      if (uA === ansA && uB === ansB) {
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> Hasil sederhananya: ${explain}`,
      };
    },
  };
}

function genCalcKaliAljabar() {
  const p = randNonZero(-7, 7);
  const q = Math.random() < 0.2 ? -p : randNonZero(-7, 7);
  const ansB = p + q;
  const ansC = p * q;
  const expr = `(${fmtLin1(1, p)})(${fmtLin1(1, q)})`;

  return {
    promptHtml: `Jabarkan perkalian dua suku berikut ke bentuk \\(x^2 + bx + c\\):<div class="calc-expr">$$${expr}$$</div>`,
    input: {
      type: "quad",
      hint: "Isi koefisien x (b) dan konstanta (c). Jika suku x habis, isi b dengan 0.",
    },
    check(panel) {
      const uB = parseIndoNumber(
        document.getElementById(`in-${panel}-b`).value,
      );
      const uC = parseIndoNumber(
        document.getElementById(`in-${panel}-c`).value,
      );
      if (uB === null || uC === null) {
        return {
          status: "empty",
          message:
            "Isi kotak koefisien x (b) dan konstanta (c) terlebih dahulu.",
        };
      }
      const explain = `$$${expr} = x^2 + (${p} + ${wrapSigned(q)})x + (${p} \\times ${wrapSigned(q)}) = ${fmtQuad(1, ansB, ansC)}$$`;
      if (uB === ansB && uC === ansC) {
        return {
          status: "ok",
          message: `<strong>Mantap, benar!</strong> ${explain}`,
        };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> Hasil penjabarannya: ${explain}`,
      };
    },
  };
}

function genCalcSubstitusi() {
  const a = randInt(1, 3);
  const b = randNonZero(-6, 6);
  const c = randNonZero(-9, 9);
  const k = randNonZero(-4, 4);
  const ans = a * k * k + b * k + c;
  const expr = fmtQuad(a, b, c);

  return {
    promptHtml: `Tentukan nilai dari bentuk aljabar berikut jika \\(x = ${k}\\):<div class="calc-expr">$$${expr}$$</div>`,
    input: {
      type: "number",
      prefix: "\\(=\\)",
      placeholder: "nilai",
      hint: "Ganti setiap x dengan angka yang diminta.",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan hasil perhitungan terlebih dahulu.",
        };
      const t1 = a * k * k;
      const t2 = b * k;
      const explain = `$$${a}(${k})^2 ${b < 0 ? "-" : "+"} ${Math.abs(b)}(${k}) ${c < 0 ? "-" : "+"} ${Math.abs(c)} = ${t1} + ${wrapSigned(t2)} + ${wrapSigned(c)} = ${ans}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 2: PLSV & PtLSV ---
function genCalcPlsvDasar() {
  const xAns = randNonZero(-7, 9);
  const a = randInt(2, 5);
  let c = randInt(1, 4);
  while (c === a) c = randInt(-2, 4) || 1;
  const p = randNonZero(-5, 5);
  const d = a * (xAns + p) - c * xAns;
  const expr = `${a}(${fmtLin1(1, p)}) = ${fmtLin1(c, d)}`;

  return {
    promptHtml: `Tentukan nilai \\(x\\) yang memenuhi persamaan berikut:<div class="calc-expr">$$${expr}$$</div>`,
    input: {
      type: "number",
      prefix: "\\(x =\\)",
      placeholder: "angka",
      hint: "Boleh bilangan negatif.",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai x terlebih dahulu.",
        };
      const coef = a - c;
      const rhs = d - a * p;
      const explain = `$$${fmtLin1(a, a * p)} = ${fmtLin1(c, d)} \\implies ${coef}x = ${rhs} \\implies x = ${xAns}$$`;
      if (val === xAns)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcPlsvPecahan() {
  const pairs = [
    [2, 3],
    [2, 4],
    [2, 5],
    [3, 4],
    [3, 5],
    [3, 6],
    [4, 6],
  ];
  const [d1, d2] = pick(pairs);
  const k = lcm(d1, d2);
  const m = randInt(1, 4);
  const xAns = k * m;
  const coef1 = k / d1;
  const coef2 = k / d2;
  const isPlus = Math.random() < 0.72;
  const coefSum = isPlus ? coef1 + coef2 : coef1 - coef2;
  const c = coefSum * m;
  const op = isPlus ? "+" : "-";
  const expr = `\\frac{x}{${d1}} ${op} \\frac{x}{${d2}} = ${c}`;

  return {
    promptHtml: `Selesaikan PLSV bentuk pecahan berikut (kalikan kedua ruas dengan KPK \\(${k}\\)):<div class="calc-expr">$$${expr}$$</div>`,
    input: { type: "number", prefix: "\\(x =\\)", placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai x terlebih dahulu.",
        };
      const explain = `Kalikan \\(${k}\\): \\(${coef1}x ${op} ${coef2}x = ${k * c} \\implies ${coefSum}x = ${k * c} \\implies x = ${xAns}\\).`;
      if (val === xAns)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcPtlsv() {
  const negCoef = Math.random() < 0.72;
  const mag = randInt(2, 6);
  const coef = negCoef ? -mag : mag;
  const a = randInt(3, 15);
  const k = randInt(-6, 8);
  const c = a + coef * k;
  const op = pick(["<", "<=", ">", ">="]);
  const ansOp = negCoef ? flipIneq(op) : op;
  const expr = `${fmtPoly([
    { c: a, v: "" },
    { c: coef, v: "x" },
  ])} ${fmtIneqLatex(op)} ${c}`;

  return {
    promptHtml: `Tentukan penyelesaian dari pertidaksamaan berikut:<div class="calc-expr">$$${expr}$$</div>`,
    input: {
      type: "ineq",
      hint: negCoef
        ? "Perhatikan tanda koefisien x — wajib dibalik jika dibagi bilangan negatif!"
        : "Pilih tanda pertidaksamaan dan angka batasnya.",
    },
    check(panel) {
      const uOp = document.getElementById(`in-${panel}-op`).value;
      const uVal = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (!uOp || uVal === null) {
        return {
          status: "empty",
          message: "Pilih tanda pertidaksamaan dan isi angka batasnya.",
        };
      }
      const flipNote = negCoef ? " (tanda dibalik karena dibagi negatif)" : "";
      const explain = `$$${coef}x ${fmtIneqLatex(op)} ${c - a} \\implies x ${fmtIneqLatex(ansOp)} ${k}$$${flipNote}`;
      if (uOp === ansOp && uVal === k) {
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      }
      if (uVal === k && uOp !== ansOp) {
        return {
          status: "warn",
          message: `<strong>Angkanya benar, tapi tandanya keliru!</strong> ${explain}`,
        };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 3: SPLDV ---
function buildSpldvData() {
  const xAns = randNonZero(-5, 7);
  const yAns = randNonZero(-5, 7);
  const pool = [-3, -2, -1, 1, 2, 3, 4];

  let a1 = 2,
    b1 = 1,
    a2 = 1,
    b2 = -1;
  for (let i = 0; i < 60; i++) {
    const tA1 = pick(pool),
      tB1 = pick(pool),
      tA2 = pick(pool),
      tB2 = pick(pool);
    const det = tA1 * tB2 - tA2 * tB1;
    const easy =
      Math.abs(tA1) === 1 ||
      Math.abs(tB1) === 1 ||
      Math.abs(tA2) === 1 ||
      Math.abs(tB2) === 1 ||
      Math.abs(tA1) === Math.abs(tA2) ||
      Math.abs(tB1) === Math.abs(tB2);
    if (det !== 0 && easy) {
      a1 = tA1;
      b1 = tB1;
      a2 = tA2;
      b2 = tB2;
      break;
    }
  }

  const c1 = a1 * xAns + b1 * yAns;
  const c2 = a2 * xAns + b2 * yAns;

  const g = gcd(b1, b2);
  const m1 = Math.abs(b2) / g;
  const m2 = Math.abs(b1) / g;
  const sameSign = b1 * b2 > 0;
  const dx = sameSign ? a1 * m1 - a2 * m2 : a1 * m1 + a2 * m2;
  const dc = sameSign ? c1 * m1 - c2 * m2 : c1 * m1 + c2 * m2;
  const elimOp = sameSign ? "kurangi" : "jumlahkan";
  const eqLatex = `\\begin{cases} ${fmtLin2(a1, b1)} = ${c1} \\\\ ${fmtLin2(a2, b2)} = ${c2} \\end{cases}`;

  const explain =
    `Eliminasi \\(y\\) (pers.1 \\(\\times ${m1}\\), pers.2 \\(\\times ${m2}\\), lalu ${elimOp}): ` +
    `\\(${dx}x = ${dc} \\implies x = ${xAns}\\). ` +
    `Substitusi ke pers.1: \\(${a1}(${xAns}) ${b1 < 0 ? "-" : "+"} ${Math.abs(b1)}y = ${c1} \\implies y = ${yAns}\\).`;

  return { a1, b1, c1, a2, b2, c2, xAns, yAns, eqLatex, explain };
}

function genCalcSpldv(mode) {
  const s = buildSpldvData();
  if (mode === "cari_xy") {
    return {
      promptHtml: `Tentukan pasangan nilai \\((x, y)\\) dari SPLDV berikut:<div class="calc-expr">$$${s.eqLatex}$$</div>`,
      input: {
        type: "pair",
        label1: "x",
        label2: "y",
        hint: "Gunakan eliminasi lalu substitusi (boleh negatif).",
      },
      check(panel) {
        const ux = parseIndoNumber(
          document.getElementById(`in-${panel}-v1`).value,
        );
        const uy = parseIndoNumber(
          document.getElementById(`in-${panel}-v2`).value,
        );
        if (ux === null || uy === null)
          return {
            status: "empty",
            message: "Isi nilai x dan y terlebih dahulu.",
          };
        if (ux === s.xAns && uy === s.yAns) {
          return {
            status: "ok",
            message: `<strong>Benar!</strong> \\((x, y) = (${s.xAns}, ${s.yAns})\\).<br />${s.explain}`,
          };
        }
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${s.explain}`,
        };
      },
    };
  }

  const p = randInt(1, 4);
  const q = randNonZero(-3, 4);
  const ans = p * s.xAns + q * s.yAns;
  const targetExpr = fmtLin2(p, q);
  return {
    promptHtml: `Jika \\((x, y)\\) penyelesaian SPLDV berikut, hitung nilai <strong>\\(${targetExpr}\\)</strong>:<div class="calc-expr">$$${s.eqLatex}$$</div>`,
    input: {
      type: "number",
      prefix: `\\(${targetExpr} =\\)`,
      placeholder: "angka",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan hasil perhitungan terlebih dahulu.",
        };
      const tail = ` Maka \\(${targetExpr} = ${p}(${s.xAns}) ${q < 0 ? "-" : "+"} ${Math.abs(q)}(${s.yAns}) = ${ans}\\).`;
      if (val === ans)
        return {
          status: "ok",
          message: `<strong>Benar!</strong> ${s.explain}${tail}`,
        };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${s.explain}${tail}`,
      };
    },
  };
}

// --- Sesi 4: Relasi & Fungsi ---
function genCalcNilaiFx() {
  const a = randNonZero(-5, 6);
  const b = randNonZero(-9, 9);
  const k = randNonZero(-5, 7);
  const ans = a * k + b;
  const fx = fmtLin1(a, b);

  return {
    promptHtml: `Diketahui rumus fungsi \\(f(x) = ${fx}\\). Berapakah nilai dari \\(f(${k})\\)?`,
    input: { type: "number", prefix: `\\(f(${k}) =\\)`, placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai fungsi terlebih dahulu.",
        };
      const explain = `$$f(${k}) = ${a}(${k}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${a * k} + ${wrapSigned(b)} = ${ans}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcPrapeta() {
  const a = randNonZero(-4, 5);
  const b = randNonZero(-8, 8);
  const k = randNonZero(-5, 7);
  const m = a * k + b;
  const fx = fmtLin1(a, b);

  return {
    promptHtml: `Diketahui \\(f(x) = ${fx}\\). Jika \\(f(k) = ${m}\\), berapakah nilai \\(k\\)?`,
    input: { type: "number", prefix: "\\(k =\\)", placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai k terlebih dahulu.",
        };
      const explain = `$$${fmtLin1(a, b, "k")} = ${m} \\implies ${a}k = ${m - b} \\implies k = ${k}$$`;
      if (val === k)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcRumusFx() {
  const a = randNonZero(-4, 5);
  const b = randNonZero(-8, 8);
  const p = randInt(-2, 3);
  const q = p + randInt(2, 4);
  const fp = a * p + b;
  const fq = a * q + b;

  return {
    promptHtml: `Suatu fungsi linear \\(f(x) = ax + b\\) memenuhi \\(f(${p}) = ${fp}\\) dan \\(f(${q}) = ${fq}\\). Tentukan nilai \\(a\\) dan \\(b\\):`,
    input: {
      type: "pair",
      label1: "a",
      label2: "b",
      hint: "Gunakan rumus gradien a = (f(q) - f(p)) / (q - p).",
    },
    check(panel) {
      const ua = parseIndoNumber(
        document.getElementById(`in-${panel}-v1`).value,
      );
      const ub = parseIndoNumber(
        document.getElementById(`in-${panel}-v2`).value,
      );
      if (ua === null || ub === null)
        return {
          status: "empty",
          message: "Isi nilai a dan b terlebih dahulu.",
        };
      const explain =
        `$$a = \\frac{${fq} - ${wrapSigned(fp)}}{${q} - ${wrapSigned(p)}} = \\frac{${fq - fp}}{${q - p}} = ${a}$$` +
        `Substitusi ke \\(f(${p}) = ${fp}\\): \\(${a}(${p}) + b = ${fp} \\implies b = ${b}\\). Jadi \\(f(x) = ${fmtLin1(a, b)}\\).`;
      if (ua === a && ub === b)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcBanyakFungsi() {
  if (Math.random() < 0.65) {
    const nA = randInt(2, 4);
    const nB = randInt(2, 4);
    const ans = Math.pow(nB, nA);
    return {
      promptHtml: `Diketahui banyak anggota himpunan \\(n(A) = ${nA}\\) dan \\(n(B) = ${nB}\\). Berapa banyak <strong>fungsi (pemetaan)</strong> yang mungkin dari \\(A\\) ke \\(B\\)?`,
      input: {
        type: "number",
        prefix: "Banyak \\(=\\)",
        placeholder: "angka",
        hint: "Ingat: dari A ke B berarti n(B) dipangkatkan n(A)!",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan jumlah pemetaan terlebih dahulu.",
          };
        const explain = `$$\\bigl[n(B)\\bigr]^{n(A)} = ${nB}^{${nA}} = ${ans}$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> Hati-hati jangan terbalik basis & pangkat: ${explain}`,
        };
      },
    };
  }

  const n = randInt(3, 5);
  const ans = factorial(n);
  return {
    promptHtml: `Jika \\(n(A) = n(B) = ${n}\\), berapa banyak <strong>korespondensi satu-satu</strong> yang dapat dibentuk dari \\(A\\) ke \\(B\\)?`,
    input: { type: "number", prefix: "Banyak \\(=\\)", placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan banyak korespondensi satu-satu.",
        };
      const mult = Array.from({ length: n }, (_, i) => n - i).join(" \\times ");
      const explain = `$$${n}! = ${mult} = ${ans}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 5: Barisan & Deret Berhingga ---
function genCalcAritUn() {
  const turun = Math.random() < 0.25;
  const a = turun ? randInt(24, 42) : randInt(2, 14);
  const b = turun ? -randInt(2, 5) : randInt(2, 8);
  const n = randInt(7, 16);
  const terms = [0, 1, 2, 3].map((i) => a + i * b).join(",\\; ");
  const ans = a + (n - 1) * b;

  return {
    promptHtml: `Tentukan suku ke-\\(${n}\\) (\\(U_{${n}}\\)) dari barisan aritmetika berikut:<div class="calc-expr">$$${terms},\\; \\dots$$</div>`,
    input: { type: "number", prefix: `\\(U_{${n}} =\\)`, placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai suku terlebih dahulu.",
        };
      const explain = `\\(a = ${a},\\; b = ${b}\\). $$U_{${n}} = ${a} + (${n} - 1)\\times${wrapSigned(b)} = ${a} + ${(n - 1) * b} = ${ans}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcAritSn() {
  const a = randInt(2, 10);
  const b = randInt(2, 6);
  const n = randInt(6, 12);
  const uN = a + (n - 1) * b;
  const ans = (n * (a + uN)) / 2;
  const terms = [0, 1, 2, 3].map((i) => a + i * b).join(" + ");

  return {
    promptHtml: `Hitung jumlah \\(${n}\\) suku pertama (\\(S_{${n}}\\)) dari deret aritmetika berikut:<div class="calc-expr">$$${terms} + \\dots$$</div>`,
    input: { type: "number", prefix: `\\(S_{${n}} =\\)`, placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan jumlah deret terlebih dahulu.",
        };
      const explain = `\\(U_{${n}} = ${a} + ${n - 1}(${b}) = ${uN}\\). $$S_{${n}} = \\frac{${n}}{2}(${a} + ${uN}) = ${fmtID(ans)}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcGeoUn() {
  const r = pick([2, 3]);
  const a = randInt(1, 5);
  const n = r === 2 ? randInt(5, 7) : randInt(4, 5);
  const terms = [0, 1, 2].map((i) => a * Math.pow(r, i)).join(",\\; ");
  const ans = a * Math.pow(r, n - 1);

  return {
    promptHtml: `Tentukan suku ke-\\(${n}\\) (\\(U_{${n}}\\)) dari barisan geometri berikut:<div class="calc-expr">$$${terms},\\; \\dots$$</div>`,
    input: { type: "number", prefix: `\\(U_{${n}} =\\)`, placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai suku terlebih dahulu.",
        };
      const explain = `\\(a = ${a},\\; r = ${r}\\). $$U_{${n}} = ${a} \\times ${r}^{${n}-1} = ${a} \\times ${fmtID(Math.pow(r, n - 1))} = ${fmtID(ans)}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcGeoSn() {
  const r = pick([2, 3]);
  const a = randInt(1, 4);
  const n = r === 2 ? randInt(4, 6) : randInt(4, 5);
  const terms = [0, 1, 2].map((i) => a * Math.pow(r, i)).join(" + ");
  const rPowN = Math.pow(r, n);
  const ans = (a * (rPowN - 1)) / (r - 1);

  return {
    promptHtml: `Hitung jumlah \\(${n}\\) suku pertama (\\(S_{${n}}\\)) dari deret geometri berikut:<div class="calc-expr">$$${terms} + \\dots$$</div>`,
    input: { type: "number", prefix: `\\(S_{${n}} =\\)`, placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan jumlah deret terlebih dahulu.",
        };
      const explain = `\\(a = ${a},\\; r = ${r}\\). $$S_{${n}} = \\frac{${a}(${r}^{${n}} - 1)}{${r} - 1} = \\frac{${a}(${fmtID(rPowN - 1)})}{${r - 1}} = ${fmtID(ans)}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// =======================================================
// ALAT BANTU BEBAS: HITUNG CEPAT Un & Sn (SESI 5)
// =======================================================
function pasangEventMiniBarisan() {
  const typeEl = document.getElementById("seq-type");
  const labelEl = document.getElementById("seq-step-label");
  const btn = document.getElementById("seq-calc-btn");

  typeEl.addEventListener("change", () => {
    labelEl.innerHTML =
      typeEl.value === "geo" ? "Rasio (\\(r\\))" : "Beda (\\(b\\))";
    renderMath(labelEl);
    jalankanAlatBarisan();
  });

  btn.addEventListener("click", jalankanAlatBarisan);
  ["seq-a", "seq-step", "seq-n"].forEach((id) => {
    document.getElementById(id).addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        jalankanAlatBarisan();
      }
    });
  });
}

function jalankanAlatBarisan() {
  const tipe = document.getElementById("seq-type").value;
  const a = Number(document.getElementById("seq-a").value);
  const step = Number(document.getElementById("seq-step").value);
  const n = Number(document.getElementById("seq-n").value);
  const out = document.getElementById("seq-out");

  out.classList.remove("err");
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(step) ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 20
  ) {
    out.classList.add("err");
    out.textContent =
      "Isi nilai awal (a), beda/rasio yang valid, dan banyak suku (n) bulat antara 1 sampai 20.";
    return;
  }

  let uN = 0;
  let sN = 0;
  const preview = [];

  if (tipe === "arit") {
    uN = a + (n - 1) * step;
    sN = (n * (2 * a + (n - 1) * step)) / 2;
    const count = Math.min(n, 6);
    for (let i = 0; i < count; i++) preview.push(fmtNumLatex(a + i * step));
  } else {
    uN = a * Math.pow(step, n - 1);
    sN = step === 1 ? a * n : (a * (Math.pow(step, n) - 1)) / (step - 1);
    if (!Number.isFinite(uN) || !Number.isFinite(sN) || Math.abs(sN) > 1e12) {
      out.classList.add("err");
      out.textContent =
        "Nilainya terlalu besar untuk ditampilkan. Coba kecilkan rasio (r) atau banyak suku (n).";
      return;
    }
    const count = Math.min(n, 6);
    for (let i = 0; i < count; i++)
      preview.push(fmtNumLatex(a * Math.pow(step, i)));
  }

  const barisanStr =
    n > 6
      ? `${preview.join(",\\; ")},\\; \\dots,\\; ${fmtNumLatex(uN)}`
      : preview.join(",\\; ");
  const nama = tipe === "geo" ? "Geometri" : "Aritmetika";
  out.innerHTML =
    `<strong>Barisan ${nama}:</strong> \\(${barisanStr}\\)<br />` +
    `<strong>Suku ke-${n}:</strong> \\(U_{${n}} = ${fmtNumLatex(uN)}\\) &nbsp;|&nbsp; ` +
    `<strong>Jumlah ${n} suku:</strong> \\(S_{${n}} = ${fmtNumLatex(sN)}\\)`;
  renderMath(out);
}

// =======================================================
// MESIN KUIS GABUNGAN (20 SOAL: 10 CEPAT + 10 CERITA)
// =======================================================
function pasangEventKuis() {
  document.getElementById("btnAcakUlangKuis").addEventListener("click", () => {
    if (!quizGraded && ambilJumlahTerjawab() > 0) {
      if (
        !confirm(
          "Acak paket soal baru? Jawaban yang sudah dipilih akan direset.",
        )
      )
        return;
    }
    resetDanBuatKuis(true);
  });

  document.getElementById("retakeQuizBtn").addEventListener("click", () => {
    resetDanBuatKuis(true);
  });

  document
    .getElementById("quizForm")
    .addEventListener("submit", handleSubmitKuis);
}

function resetDanBuatKuis(scrollToTop) {
  quizGraded = false;
  document.getElementById("quizResultPanel").hidden = true;
  document.getElementById("quizResultPanel").innerHTML = "";
  document.getElementById("submitQuizBtn").hidden = false;
  document.getElementById("submitQuizBtn").disabled = false;
  document.getElementById("submitQuizBtn").textContent =
    "PERIKSA & SIMPAN NILAI";
  document.getElementById("retakeQuizBtn").hidden = true;

  buatPaketKuis();
  if (scrollToTop) {
    document
      .getElementById("panel-kuis")
      .scrollIntoView({ behavior: "smooth", block: "start" });
  }
  tampilkanToast("Paket 20 soal Aljabar baru sudah siap!", "success");
}

function buatPaketKuis() {
  const cepat = [
    qCepat1Sederhana(),
    qCepat2Kali(),
    qCepat3Plsv(),
    qCepat4Ptlsv(),
    qCepat5Spldv(),
    qCepat6SpldvNilai(),
    qCepat7NilaiFx(),
    qCepat8BanyakFungsi(),
    qCepat9Arit(),
    qCepat10Geo(),
  ];

  const cerita = [
    qCerita11Keliling(),
    qCerita12SisaBelanja(),
    qCerita13PersegiPlsv(),
    qCerita14AnggaranPtlsv(),
    qCerita15BelanjaSpldv(),
    qCerita16ParkirSpldv(),
    qCerita17TarifTaksi(),
    qCerita18RumusFx(),
    qCerita19KursiArit(),
    qCerita20TaliGeo(),
  ];

  quizQuestions = [
    ...cepat.map((q, i) => ({
      ...q,
      num: i + 1,
      part: "cepat",
      kindLabel: "Soal Cepat",
    })),
    ...cerita.map((q, i) => ({
      ...q,
      num: i + 11,
      part: "cerita",
      kindLabel: "Soal Cerita",
    })),
  ];

  renderQuizList("quizCepatList", quizQuestions.slice(0, 10));
  renderQuizList("quizCeritaList", quizQuestions.slice(10, 20));
  updateAnsweredCount();
  renderMath(document.getElementById("quizForm"));
}

function renderQuizList(containerId, list) {
  const container = document.getElementById(containerId);
  const letters = ["A", "B", "C", "D"];

  container.innerHTML = list
    .map((q) => {
      const optsHtml = q.options
        .map(
          (optLatex, idx) => `
            <label class="q-option" data-qnum="${q.num}" data-idx="${idx}">
              <input type="radio" class="q-opt-input" name="q_${q.num}" value="${idx}" />
              <span class="q-opt-letter">${letters[idx]}</span>
              <span class="q-opt-text">${optLatex}</span>
            </label>
          `,
        )
        .join("");

      return `
        <article class="quiz-card" id="qcard-${q.num}">
          <div class="quiz-card-head">
            <span class="q-num">${q.num}</span>
            <span class="q-topic-tag">${q.topic}</span>
            <span class="q-kind-tag">${q.kindLabel}</span>
          </div>
          <p class="q-stem">${q.stem}</p>
          ${q.expr ? `<div class="q-expr">$$${q.expr}$$</div>` : ""}
          <div class="q-options">${optsHtml}</div>
          <div class="q-explanation" id="qexp-${q.num}" hidden></div>
        </article>
      `;
    })
    .join("");

  container.querySelectorAll(".q-option").forEach((label) => {
    label.addEventListener("click", () => {
      if (quizGraded) return;
      const qNum = Number(label.dataset.qnum);
      const card = document.getElementById(`qcard-${qNum}`);
      card
        .querySelectorAll(".q-option")
        .forEach((el) => el.classList.remove("selected"));
      label.classList.add("selected");
      const radio = label.querySelector("input");
      if (radio) radio.checked = true;
      card.classList.add("answered");
      card.classList.remove("unanswered");
      updateAnsweredCount();
    });
  });
}

function ambilJumlahTerjawab() {
  let count = 0;
  for (const q of quizQuestions) {
    if (document.querySelector(`input[name="q_${q.num}"]:checked`)) count++;
  }
  return count;
}

function updateAnsweredCount() {
  document.getElementById("answeredCountPill").textContent =
    `Terjawab: ${ambilJumlahTerjawab()} / 20`;
}

// --- 10 Generator Soal Cepat (Bagian A) ---
function qCepat1Sederhana() {
  const p = randInt(2, 4);
  const q = randInt(2, 3);
  const a = randInt(1, 3);
  const c = randInt(1, 3);
  const b = randNonZero(-5, 5);
  const d = randNonZero(-5, 5);
  const A = p * a - q * c;
  const B = p * b - q * d;
  if (A === 0) return qCepat1Sederhana();

  const expr = `${p}(${fmtLin1(a, b)}) - ${q}(${fmtLin1(c, d)})`;
  const mk = (ca, cb) => ({
    key: `${ca}|${cb}`,
    latex: `\\(${fmtLin1(ca, cb)}\\)`,
  });

  const mcq = buildMcq(
    mk(A, B),
    [mk(A, p * b + q * d), mk(p * a + q * c, B), mk(A, -B), mk(A + 1, B)],
    (g) => mk(A + g, B - g),
  );

  return {
    topic: "Bentuk Aljabar",
    stem: "Bentuk sederhana dari operasi aljabar berikut adalah...",
    expr,
    ...mcq,
    explanation: `Distributif lalu gabung suku sejenis: \\(${fmtPoly([
      { c: p * a, v: "x" },
      { c: p * b, v: "" },
      { c: -q * c, v: "x" },
      { c: -q * d, v: "" },
    ])} = ${fmtLin1(A, B)}\\).`,
  };
}

function qCepat2Kali() {
  const a = pick([1, 2]);
  const p = randNonZero(-5, 6);
  const q = randNonZero(-5, 6);
  const B = a * q + p;
  const C = p * q;
  const expr = `(${fmtLin1(a, p)})(${fmtLin1(1, q)})`;
  const mk = (cb, cc) => ({
    key: `${cb}|${cc}`,
    latex: `\\(${fmtQuad(a, cb, cc)}\\)`,
  });

  const mcq = buildMcq(
    mk(B, C),
    [mk(-B, C), mk(B, -C), mk(p + q, C), mk(B + 1, C)],
    (g) => mk(B + g + 1, C),
  );

  return {
    topic: "Bentuk Aljabar",
    stem: "Hasil penjabaran dari perkalian dua suku berikut adalah...",
    expr,
    ...mcq,
    explanation: `\\(${expr} = ${a}x^2 + (${a * q}x) + (${p}x) + (${C}) = ${fmtQuad(a, B, C)}\\).`,
  };
}

function qCepat3Plsv() {
  if (Math.random() < 0.55) {
    const xAns = randNonZero(-6, 9);
    const a = randInt(2, 5);
    let c = randInt(1, 4);
    while (c === a) c = randInt(1, 3);
    const p = randNonZero(-5, 5);
    const d = a * (xAns + p) - c * xAns;
    const expr = `${a}(${fmtLin1(1, p)}) = ${fmtLin1(c, d)}`;

    const mcq = buildMcq(
      { key: `${xAns}`, latex: `\\(x = ${xAns}\\)` },
      [
        { key: `${-xAns}`, latex: `\\(x = ${-xAns}\\)` },
        { key: `${xAns + 1}`, latex: `\\(x = ${xAns + 1}\\)` },
        { key: `${xAns - 1}`, latex: `\\(x = ${xAns - 1}\\)` },
        { key: `${xAns + 2}`, latex: `\\(x = ${xAns + 2}\\)` },
      ],
      (g) => ({ key: `${xAns + g + 2}`, latex: `\\(x = ${xAns + g + 2}\\)` }),
    );

    return {
      topic: "PLSV & PtLSV",
      stem: "Nilai \\(x\\) yang memenuhi persamaan linear berikut adalah...",
      expr,
      ...mcq,
      explanation: `\\(${fmtLin1(a, a * p)} = ${fmtLin1(c, d)} \\implies ${a - c}x = ${d - a * p} \\implies x = ${xAns}\\).`,
    };
  }

  const [d1, d2] = pick([
    [2, 3],
    [2, 4],
    [3, 4],
    [2, 5],
  ]);
  const k = lcm(d1, d2);
  const m = randInt(1, 4);
  const xAns = k * m;
  const c1 = k / d1;
  const c2 = k / d2;
  const c = (c1 + c2) * m;

  const mcq = buildMcq(
    { key: `${xAns}`, latex: `\\(x = ${xAns}\\)` },
    [
      {
        key: `${Math.round(xAns / 2)}`,
        latex: `\\(x = ${Math.round(xAns / 2)}\\)`,
      },
      { key: `${xAns + k}`, latex: `\\(x = ${xAns + k}\\)` },
      {
        key: `${Math.max(1, xAns - 2)}`,
        latex: `\\(x = ${Math.max(1, xAns - 2)}\\)`,
      },
      { key: `${c}`, latex: `\\(x = ${c}\\)` },
    ],
    (g) => ({ key: `${xAns + g * 3}`, latex: `\\(x = ${xAns + g * 3}\\)` }),
  );

  return {
    topic: "PLSV & PtLSV",
    stem: "Penyelesaian dari PLSV pecahan berikut adalah...",
    expr: `\\frac{x}{${d1}} + \\frac{x}{${d2}} = ${c}`,
    ...mcq,
    explanation: `Kalikan kedua ruas dengan KPK \\(${k}\\): \\(${c1}x + ${c2}x = ${k * c} \\implies ${c1 + c2}x = ${k * c} \\implies x = ${xAns}\\).`,
  };
}

function qCepat4Ptlsv() {
  const b = randInt(2, 6);
  const a = randInt(4, 16);
  const k = randInt(-5, 7);
  const c = a - b * k;
  const op = pick(["<", "<=", ">", ">="]);
  const ansOp = flipIneq(op);
  const expr = `${a} - ${b}x ${fmtIneqLatex(op)} ${c}`;
  const mk = (o, v) => ({
    key: `${o}|${v}`,
    latex: `\\(x ${fmtIneqLatex(o)} ${v}\\)`,
  });

  const mcq = buildMcq(
    mk(ansOp, k),
    [mk(op, k), mk(ansOp, -k), mk(op, -k), mk(ansOp, k + 1)],
    (g) => mk(ansOp, k + g + 1),
  );

  return {
    topic: "PLSV & PtLSV",
    stem: "Himpunan penyelesaian dari pertidaksamaan berikut adalah...",
    expr,
    ...mcq,
    explanation: `\\(-${b}x ${fmtIneqLatex(op)} ${c - a}\\). Bagi kedua ruas dengan \\(-${b}\\) (tanda wajib dibalik): \\(x ${fmtIneqLatex(ansOp)} ${k}\\).`,
  };
}

function qCepat5Spldv() {
  const s = buildSpldvData();
  const mk = (x, y) => ({ key: `${x},${y}`, latex: `\\((${x},\\; ${y})\\)` });

  const mcq = buildMcq(
    mk(s.xAns, s.yAns),
    [
      mk(s.yAns, s.xAns),
      mk(-s.xAns, s.yAns),
      mk(s.xAns, -s.yAns),
      mk(s.xAns + 1, s.yAns),
    ],
    (g) => mk(s.xAns + g, s.yAns - 1),
  );

  return {
    topic: "SPLDV",
    stem: "Pasangan \\((x, y)\\) yang merupakan penyelesaian SPLDV berikut adalah...",
    expr: s.eqLatex,
    ...mcq,
    explanation: s.explain,
  };
}

function qCepat6SpldvNilai() {
  const s = buildSpldvData();
  const p = randInt(2, 4);
  const q = randNonZero(-3, 3);
  const ans = p * s.xAns + q * s.yAns;
  const target = fmtLin2(p, q);

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}\\)` },
    [
      {
        key: `${p * s.yAns + q * s.xAns}`,
        latex: `\\(${p * s.yAns + q * s.xAns}\\)`,
      },
      { key: `${ans + p}`, latex: `\\(${ans + p}\\)` },
      { key: `${ans - q}`, latex: `\\(${ans - q}\\)` },
      { key: `${-ans}`, latex: `\\(${-ans}\\)` },
    ],
    (g) => ({ key: `${ans + g * 2 + 1}`, latex: `\\(${ans + g * 2 + 1}\\)` }),
  );

  return {
    topic: "SPLDV",
    stem: `Jika \\((x, y)\\) adalah penyelesaian sistem berikut, nilai dari \\(${target}\\) adalah...`,
    expr: s.eqLatex,
    ...mcq,
    explanation: `${s.explain} Jadi \\(${target} = ${p}(${s.xAns}) ${q < 0 ? "-" : "+"} ${Math.abs(q)}(${s.yAns}) = ${ans}\\).`,
  };
}

function qCepat7NilaiFx() {
  const a = randNonZero(-5, 6);
  const b = randNonZero(-9, 9);
  const k = randNonZero(-4, 6);
  const ans = a * k + b;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}\\)` },
    [
      { key: `${a * k - b}`, latex: `\\(${a * k - b}\\)` },
      { key: `${-a * k + b}`, latex: `\\(${-a * k + b}\\)` },
      { key: `${ans + a}`, latex: `\\(${ans + a}\\)` },
      { key: `${ans - 2}`, latex: `\\(${ans - 2}\\)` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `\\(${ans + g * 3}\\)` }),
  );

  return {
    topic: "Relasi & Fungsi",
    stem: `Diketahui fungsi \\(f(x) = ${fmtLin1(a, b)}\\). Nilai dari \\(f(${k})\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(f(${k}) = ${a}(${k}) ${b < 0 ? "-" : "+"} ${Math.abs(b)} = ${a * k} + ${wrapSigned(b)} = ${ans}\\).`,
  };
}

function qCepat8BanyakFungsi() {
  if (Math.random() < 0.65) {
    const nA = randInt(2, 4);
    let nB = randInt(2, 4);
    if (nB === nA) nB = nA === 4 ? 2 : nA + 1;
    const ans = Math.pow(nB, nA);

    const mcq = buildMcq(
      { key: `${ans}`, latex: `${fmtID(ans)}` },
      [
        { key: `${Math.pow(nA, nB)}`, latex: `${fmtID(Math.pow(nA, nB))}` },
        { key: `${nA * nB}`, latex: `${nA * nB}` },
        { key: `${nA + nB}`, latex: `${nA + nB}` },
        { key: `${ans + nB}`, latex: `${fmtID(ans + nB)}` },
      ],
      (g) => ({ key: `${ans + g * 5}`, latex: `${fmtID(ans + g * 5)}` }),
    );

    return {
      topic: "Relasi & Fungsi",
      stem: `Diketahui \\(n(A) = ${nA}\\) dan \\(n(B) = ${nB}\\). Banyak pemetaan (fungsi) dari \\(A\\) ke \\(B\\) adalah...`,
      expr: null,
      ...mcq,
      explanation: `Banyak fungsi \\(A \\to B = n(B)^{n(A)} = ${nB}^{${nA}} = ${ans}\\).`,
    };
  }

  const n = pick([3, 4, 5]);
  const ans = factorial(n);
  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans}` },
    [
      { key: `${n * n}`, latex: `${n * n}` },
      { key: `${n * 2}`, latex: `${n * 2}` },
      { key: `${Math.pow(2, n)}`, latex: `${Math.pow(2, n)}` },
      { key: `${ans + n}`, latex: `${ans + n}` },
    ],
    (g) => ({ key: `${ans + g * 6}`, latex: `${ans + g * 6}` }),
  );

  return {
    topic: "Relasi & Fungsi",
    stem: `Jika \\(n(A) = n(B) = ${n}\\), banyak korespondensi satu-satu antara \\(A\\) dan \\(B\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `Korespondensi satu-satu \\(= ${n}! = ${ans}\\).`,
  };
}

function qCepat9Arit() {
  const a = randInt(2, 12);
  const b = randInt(2, 7);
  const askSum = Math.random() < 0.5;
  const n = askSum ? randInt(7, 12) : randInt(9, 18);
  const uN = a + (n - 1) * b;
  const sN = (n * (a + uN)) / 2;
  const ans = askSum ? sN : uN;
  const terms = [0, 1, 2, 3]
    .map((i) => a + i * b)
    .join(askSum ? " + " : ",\\; ");

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtID(ans)}\\)` },
    askSum
      ? [
          { key: `${uN}`, latex: `\\(${fmtID(uN)}\\)` },
          { key: `${ans + n}`, latex: `\\(${fmtID(ans + n)}\\)` },
          {
            key: `${Math.max(1, ans - b)}`,
            latex: `\\(${fmtID(Math.max(1, ans - b))}\\)`,
          },
          { key: `${n * (a + uN)}`, latex: `\\(${fmtID(n * (a + uN))}\\)` },
        ]
      : [
          { key: `${a + n * b}`, latex: `\\(${fmtID(a + n * b)}\\)` },
          { key: `${ans - b}`, latex: `\\(${fmtID(ans - b)}\\)` },
          { key: `${ans + 2}`, latex: `\\(${fmtID(ans + 2)}\\)` },
          { key: `${ans - 2}`, latex: `\\(${fmtID(ans - 2)}\\)` },
        ],
    (g) => ({ key: `${ans + g * 5}`, latex: `\\(${fmtID(ans + g * 5)}\\)` }),
  );

  return {
    topic: "Barisan & Deret",
    stem: askSum
      ? `Jumlah \\(${n}\\) suku pertama dari deret aritmetika berikut adalah...`
      : `Suku ke-\\(${n}\\) dari barisan aritmetika berikut adalah...`,
    expr: `${terms}${askSum ? " + " : ",\\; "}\\dots`,
    ...mcq,
    explanation: askSum
      ? `\\(U_{${n}} = ${a} + ${n - 1}(${b}) = ${uN}\\), maka \\(S_{${n}} = \\frac{${n}}{2}(${a} + ${uN}) = ${fmtID(sN)}\\).`
      : `\\(a = ${a},\\; b = ${b}\\). \\(U_{${n}} = ${a} + (${n} - 1)(${b}) = ${fmtID(uN)}\\).`,
  };
}

function qCepat10Geo() {
  const r = pick([2, 3]);
  const a = randInt(1, 5);
  const askSum = Math.random() < 0.45;
  const n = r === 2 ? randInt(4, 6) : randInt(4, 5);
  const uN = a * Math.pow(r, n - 1);
  const sN = (a * (Math.pow(r, n) - 1)) / (r - 1);
  const ans = askSum ? sN : uN;
  const terms = [0, 1, 2]
    .map((i) => a * Math.pow(r, i))
    .join(askSum ? " + " : ",\\; ");

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtID(ans)}\\)` },
    [
      {
        key: `${askSum ? uN : a * Math.pow(r, n)}`,
        latex: `\\(${fmtID(askSum ? uN : a * Math.pow(r, n))}\\)`,
      },
      { key: `${ans * r}`, latex: `\\(${fmtID(ans * r)}\\)` },
      {
        key: `${Math.max(2, Math.round(ans / r))}`,
        latex: `\\(${fmtID(Math.max(2, Math.round(ans / r)))}\\)`,
      },
      { key: `${ans + a * r}`, latex: `\\(${fmtID(ans + a * r)}\\)` },
    ],
    (g) => ({ key: `${ans + g * 8}`, latex: `\\(${fmtID(ans + g * 8)}\\)` }),
  );

  return {
    topic: "Barisan & Deret",
    stem: askSum
      ? `Jumlah \\(${n}\\) suku pertama dari deret geometri berikut adalah...`
      : `Suku ke-\\(${n}\\) dari barisan geometri berikut adalah...`,
    expr: `${terms}${askSum ? " + " : ",\\; "}\\dots`,
    ...mcq,
    explanation: askSum
      ? `\\(S_{${n}} = \\frac{${a}(${r}^{${n}} - 1)}{${r} - 1} = ${fmtID(sN)}\\).`
      : `\\(U_{${n}} = ${a} \\times ${r}^{${n} - 1} = ${fmtID(uN)}\\).`,
  };
}

// --- 10 Generator Soal Cerita (Bagian B) ---
function qCerita11Keliling() {
  const a = randInt(2, 4);
  const b = randInt(1, 6);
  const c = randInt(1, 3);
  const d = randNonZero(-4, 5);
  const sumA = a + c;
  const sumB = b + d;
  if (sumB === 0) return qCerita11Keliling();
  const kelA = 2 * sumA;
  const kelB = 2 * sumB;

  const mk = (ca, cb) => ({
    key: `${ca}|${cb}`,
    latex: `\\((${fmtLin1(ca, cb)})\\text{ cm}\\)`,
  });
  const mcq = buildMcq(
    mk(kelA, kelB),
    [mk(sumA, sumB), mk(kelA, sumB), mk(sumA, kelB), mk(kelA, -kelB)],
    (g) => mk(kelA + g, kelB + 2),
  );

  return {
    topic: "Bentuk Aljabar",
    stem: `Sebuah taman persegi panjang memiliki panjang \\((${fmtLin1(a, b)})\\text{ cm}\\) dan lebar \\((${fmtLin1(c, d)})\\text{ cm}\\). Keliling taman tersebut dalam bentuk aljabar paling sederhana adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(K = 2(p + l) = 2\\bigl((${fmtLin1(a, b)}) + (${fmtLin1(c, d)})\\bigr) = 2(${fmtLin1(sumA, sumB)}) = ${fmtLin1(kelA, kelB)}\\text{ cm}\\).`,
  };
}

function qCerita12SisaBelanja() {
  const uang = pick([50000, 75000, 100000]);
  const p = randInt(2, 5);
  const q = randInt(2, 5);
  const mk = (s1, s2, a, b) => ({
    key: `${s1}${a}|${s2}${b}`,
    latex: `\\(${fmtID(uang)} ${s1} ${a}x ${s2} ${b}y\\)`,
  });

  const mcq = buildMcq(
    mk("-", "-", p, q),
    [
      mk("-", "+", p, q),
      mk("+", "+", p, q),
      mk("-", "-", q, p),
      mk("+", "-", p, q),
    ],
    (g) => mk("-", "-", p + g, q),
  );

  return {
    topic: "Bentuk Aljabar",
    stem: `Rina membawa uang <strong>${fmtRp(uang)}</strong>. Ia membeli \\(${p}\\) buku tulis seharga \\(x\\) rupiah/buah dan \\(${q}\\) pena seharga \\(y\\) rupiah/buah. Bentuk aljabar untuk menyatakan sisa uang Rina (dalam rupiah) adalah...`,
    expr: null,
    ...mcq,
    explanation: `Total belanja \\(= ${p}x + ${q}y\\). Sisa uang \\(= ${fmtID(uang)} - (${p}x + ${q}y) = ${fmtID(uang)} - ${p}x - ${q}y\\).`,
  };
}

function qCerita13PersegiPlsv() {
  const l = randInt(6, 15);
  const d = randInt(2, 8);
  const p = l + d;
  const kel = 2 * (p + l);
  const askLuas = Math.random() < 0.55;
  const ans = askLuas ? p * l : p;

  const mcq = buildMcq(
    { key: `${ans}`, latex: askLuas ? `${fmtID(ans)} cm²` : `${ans} cm` },
    askLuas
      ? [
          { key: `${l * l}`, latex: `${fmtID(l * l)} cm²` },
          { key: `${p * p}`, latex: `${fmtID(p * p)} cm²` },
          { key: `${ans + d * 2}`, latex: `${fmtID(ans + d * 2)} cm²` },
          {
            key: `${Math.max(10, ans - l)}`,
            latex: `${fmtID(Math.max(10, ans - l))} cm²`,
          },
        ]
      : [
          { key: `${l}`, latex: `${l} cm` },
          { key: `${p + d}`, latex: `${p + d} cm` },
          { key: `${p + 2}`, latex: `${p + 2} cm` },
          { key: `${Math.max(2, p - 2)}`, latex: `${Math.max(2, p - 2)} cm` },
        ],
    (g) => ({
      key: `${ans + g * 5}`,
      latex: askLuas ? `${fmtID(ans + g * 5)} cm²` : `${ans + g * 5} cm`,
    }),
  );

  return {
    topic: "PLSV & PtLSV",
    stem: `Panjang sebuah persegi panjang \\(${d}\\text{ cm}\\) lebihnya dari lebarnya. Jika keliling persegi panjang tersebut \\(${kel}\\text{ cm}\\), maka ${askLuas ? "<strong>luasnya</strong>" : "<strong>panjangnya</strong>"} adalah...`,
    expr: null,
    ...mcq,
    explanation: `Misal lebar \\(= x\\), panjang \\(= x + ${d}\\). \\(2(x + x + ${d}) = ${kel} \\implies 2x + ${d} = ${kel / 2} \\implies x = ${l}\\text{ cm}\\), sehingga panjang \\(= ${p}\\text{ cm}\\) dan luas \\(= ${p} \\times ${l} = ${fmtID(p * l)}\\text{ cm}^2\\).`,
  };
}

function qCerita14AnggaranPtlsv() {
  const harga = pick([8000, 10000, 12000, 15000]);
  const ongkir = pick([10000, 12000, 15000, 20000]);
  const nMax = randInt(3, 8);
  const sisa = pick([0, 2000, 4000, 5000, 6000]);
  const rem = Math.min(sisa, harga - 1000);
  const budget = ongkir + nMax * harga + rem;

  const mcq = buildMcq(
    { key: `${nMax}`, latex: `${nMax} kotak` },
    [
      { key: `${nMax + 1}`, latex: `${nMax + 1} kotak` },
      { key: `${nMax - 1}`, latex: `${nMax - 1} kotak` },
      { key: `${nMax + 2}`, latex: `${nMax + 2} kotak` },
      {
        key: `${Math.floor(budget / harga)}`,
        latex: `${Math.floor(budget / harga)} kotak`,
      },
    ],
    (g) => ({ key: `${nMax + g + 2}`, latex: `${nMax + g + 2} kotak` }),
  );

  return {
    topic: "PLSV & PtLSV",
    stem: `Dina memesan kotak kue seharga ${fmtRp(harga)}/kotak secara daring dengan ongkos kirim tetap ${fmtRp(ongkir)}. Jika uang Dina <strong>${fmtRp(budget)}</strong>, banyak kotak kue paling banyak yang dapat dibeli adalah...`,
    expr: null,
    ...mcq,
    explanation: `Model PtLSV: \\(${fmtID(ongkir)} + ${fmtID(harga)}n \\le ${fmtID(budget)} \\implies ${fmtID(harga)}n \\le ${fmtID(budget - ongkir)} \\implies n \\le ${fmtNumLatex((budget - ongkir) / harga)}\\). Jadi paling banyak \\(${nMax}\\) kotak.`,
  };
}

function qCerita15BelanjaSpldv() {
  const x = pick([3000, 4000, 5000, 6000, 7000]);
  let y = pick([2000, 3000, 4000, 5000]);
  while (y === x) y = pick([2000, 3000, 4000, 5000]);

  const [a1, b1, a2, b2] = pick([
    [2, 1, 1, 2],
    [3, 1, 1, 2],
    [2, 3, 1, 1],
    [3, 2, 1, 1],
    [4, 1, 2, 2],
  ]);
  const t1 = a1 * x + b1 * y;
  const t2 = a2 * x + b2 * y;
  const p = randInt(1, 3);
  const q = randInt(1, 3);
  const ans = p * x + q * y;

  const mcq = buildMcq(
    { key: `${ans}`, latex: fmtRp(ans) },
    [
      { key: `${ans + 2000}`, latex: fmtRp(ans + 2000) },
      {
        key: `${Math.max(2000, ans - 2000)}`,
        latex: fmtRp(Math.max(2000, ans - 2000)),
      },
      { key: `${p * y + q * x}`, latex: fmtRp(p * y + q * x) },
      { key: `${ans + 3000}`, latex: fmtRp(ans + 3000) },
    ],
    (g) => ({ key: `${ans + g * 4000}`, latex: fmtRp(ans + g * 4000) }),
  );

  return {
    topic: "SPLDV",
    stem: `Di koperasi sekolah, \\(${a1}\\) buku dan \\(${b1}\\) pulpen seharga ${fmtRp(t1)}, sedangkan \\(${a2}\\) buku dan \\(${b2}\\) pulpen seharga ${fmtRp(t2)}. Harga \\(${p}\\) buku dan \\(${q}\\) pulpen adalah...`,
    expr: null,
    ...mcq,
    explanation: `Eliminasi SPLDV diperoleh harga 1 buku \\(x =\\) ${fmtRp(x)} dan 1 pulpen \\(y =\\) ${fmtRp(y)}. Maka \\(${p}x + ${q}y =\\) <strong>${fmtRp(ans)}</strong>.`,
  };
}

function qCerita16ParkirSpldv() {
  const m = randInt(12, 32);
  let c = randInt(6, 20);
  while (c === m) c = randInt(6, 20);
  const total = m + c;
  const roda = 2 * m + 4 * c;
  const askMobil = Math.random() < 0.5;
  const ans = askMobil ? c : m;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} unit` },
    [
      { key: `${askMobil ? m : c}`, latex: `${askMobil ? m : c} unit` },
      { key: `${ans + 2}`, latex: `${ans + 2} unit` },
      { key: `${Math.max(1, ans - 2)}`, latex: `${Math.max(1, ans - 2)} unit` },
      { key: `${ans + 4}`, latex: `${ans + 4} unit` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `${ans + g * 3} unit` }),
  );

  return {
    topic: "SPLDV",
    stem: `Di tempat parkir terdapat \\(${total}\\) kendaraan yang terdiri dari motor (beroda 2) dan mobil (beroda 4). Jika jumlah seluruh rodanya \\(${roda}\\), banyak <strong>${askMobil ? "mobil" : "motor"}</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(m + c = ${total}\\) dan \\(2m + 4c = ${roda}\\). Eliminasi \\(m\\): \\(2c = ${roda} - ${2 * total} = ${2 * c} \\implies c = ${c}\\) mobil dan \\(m = ${m}\\) motor.`,
  };
}

function qCerita17TarifTaksi() {
  const a = pick([5000, 6000, 7000, 8000, 10000]);
  const b = pick([2500, 3000, 3500, 4000, 5000]);
  const k = randInt(4, 14);
  const ans = a + b * k;

  const mcq = buildMcq(
    { key: `${ans}`, latex: fmtRp(ans) },
    [
      { key: `${b * k}`, latex: fmtRp(b * k) },
      { key: `${ans + b}`, latex: fmtRp(ans + b) },
      {
        key: `${Math.max(5000, ans - b)}`,
        latex: fmtRp(Math.max(5000, ans - b)),
      },
      { key: `${a * k + b}`, latex: fmtRp(a * k + b) },
    ],
    (g) => ({ key: `${ans + g * 2000}`, latex: fmtRp(ans + g * 2000) }),
  );

  return {
    topic: "Relasi & Fungsi",
    stem: `Tarif layanan ojek daring mengikuti fungsi \\(f(x) = ${fmtID(a)} + ${fmtID(b)}x\\) dengan \\(x\\) adalah jarak tempuh dalam km. Biaya untuk perjalanan sejauh \\(${k}\\text{ km}\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(f(${k}) = ${fmtID(a)} + ${fmtID(b)}(${k}) = ${fmtID(a)} + ${fmtID(b * k)} =\\) <strong>${fmtRp(ans)}</strong>.`,
  };
}

function qCerita18RumusFx() {
  const a = randInt(2, 6);
  const b = randNonZero(-6, 8);
  const p = randInt(1, 3);
  const q = p + randInt(2, 4);
  const r = q + randInt(2, 4);
  const fp = a * p + b;
  const fq = a * q + b;
  const ans = a * r + b;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} cm` },
    [
      { key: `${ans + a}`, latex: `${ans + a} cm` },
      { key: `${ans - a}`, latex: `${ans - a} cm` },
      { key: `${ans + 2}`, latex: `${ans + 2} cm` },
      { key: `${fq + a}`, latex: `${fq + a} cm` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `${ans + g * 3} cm` }),
  );

  return {
    topic: "Relasi & Fungsi",
    stem: `Tinggi sebuah tanaman bertambah secara linear mengikuti \\(h(t) = at + b\\). Pada hari ke-\\(${p}\\) tingginya \\(${fp}\\text{ cm}\\) dan pada hari ke-\\(${q}\\) tingginya \\(${fq}\\text{ cm}\\). Tinggi tanaman pada hari ke-\\(${r}\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(a = \\frac{${fq} - ${fp}}{${q} - ${p}} = ${a}\\) dan \\(b = ${fp} - ${a}(${p}) = ${b}\\). Jadi \\(h(${r}) = ${a}(${r}) + ${wrapSigned(b)} = ${ans}\\text{ cm}\\).`,
  };
}

function qCerita19KursiArit() {
  const a = randInt(12, 24);
  const b = randInt(2, 5);
  const n = randInt(8, 12);
  const uN = a + (n - 1) * b;
  const ans = (n * (a + uN)) / 2;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} kursi` },
    [
      { key: `${uN}`, latex: `${fmtID(uN)} kursi` },
      { key: `${ans + a}`, latex: `${fmtID(ans + a)} kursi` },
      {
        key: `${ans - b * n}`,
        latex: `${fmtID(Math.max(10, ans - b * n))} kursi`,
      },
      { key: `${n * (a + uN)}`, latex: `${fmtID(n * (a + uN))} kursi` },
    ],
    (g) => ({ key: `${ans + g * 10}`, latex: `${fmtID(ans + g * 10)} kursi` }),
  );

  return {
    topic: "Barisan & Deret",
    stem: `Di sebuah gedung pertunjukan, baris paling depan memiliki \\(${a}\\) kursi. Setiap baris di belakangnya selalu bertambah \\(${b}\\) kursi. Jika terdapat \\(${n}\\) baris kursi, jumlah seluruh kursi di gedung itu adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(U_{${n}} = ${a} + ${n - 1}(${b}) = ${uN}\\). Total kursi \\(S_{${n}} = \\frac{${n}}{2}(${a} + ${uN}) = ${fmtID(ans)}\\) kursi.`,
  };
}

function qCerita20TaliGeo() {
  const r = pick([2, 3]);
  const a = randInt(2, 6);
  const n = r === 2 ? randInt(4, 6) : randInt(4, 5);
  const rPowN = Math.pow(r, n);
  const ans = (a * (rPowN - 1)) / (r - 1);

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} cm` },
    [
      {
        key: `${a * Math.pow(r, n - 1)}`,
        latex: `${fmtID(a * Math.pow(r, n - 1))} cm`,
      },
      { key: `${ans + a}`, latex: `${fmtID(ans + a)} cm` },
      { key: `${ans - a}`, latex: `${fmtID(Math.max(4, ans - a))} cm` },
      { key: `${a * rPowN}`, latex: `${fmtID(a * rPowN)} cm` },
    ],
    (g) => ({ key: `${ans + g * 12}`, latex: `${fmtID(ans + g * 12)} cm` }),
  );

  return {
    topic: "Barisan & Deret",
    stem: `Seutas tali dipotong menjadi \\(${n}\\) bagian sehingga panjang tiap potongan membentuk barisan geometri. Jika potongan terpendek \\(${a}\\text{ cm}\\) dan rasio panjang antar potongan berturut-turut adalah \\(${r}\\), panjang tali semula adalah...`,
    expr: null,
    ...mcq,
    explanation: `Panjang tali semula adalah jumlah deret geometri: \\(S_{${n}} = \\frac{${a}(${r}^{${n}} - 1)}{${r} - 1} = \\frac{${a}(${fmtID(rPowN - 1)})}{${r - 1}} = ${fmtID(ans)}\\text{ cm}\\).`,
  };
}

// =======================================================
// PENILAIAN & SIMPAN SKOR KE APPS SCRIPT
// =======================================================
async function handleSubmitKuis(e) {
  e.preventDefault();
  if (quizGraded) return;

  // Pastikan seluruh 20 soal terjawab
  let firstUnanswered = null;
  quizQuestions.forEach((q) => {
    const picked = document.querySelector(`input[name="q_${q.num}"]:checked`);
    const card = document.getElementById(`qcard-${q.num}`);
    if (!picked) {
      card.classList.add("unanswered");
      if (!firstUnanswered) firstUnanswered = card;
    }
  });

  if (firstUnanswered) {
    firstUnanswered.scrollIntoView({ behavior: "smooth", block: "center" });
    firstUnanswered.classList.remove("shake");
    void firstUnanswered.offsetWidth;
    firstUnanswered.classList.add("shake");
    tampilkanToast("Masih ada soal yang belum dijawab!", "warn");
    return;
  }

  quizGraded = true;
  let cepatBenar = 0;
  let ceritaBenar = 0;

  quizQuestions.forEach((q) => {
    const picked = document.querySelector(`input[name="q_${q.num}"]:checked`);
    const val = Number(picked.value);
    const card = document.getElementById(`qcard-${q.num}`);
    const optLabels = card.querySelectorAll(".q-option");
    const expEl = document.getElementById(`qexp-${q.num}`);

    card.classList.remove("answered", "unanswered");
    optLabels.forEach((el, idx) => {
      const inp = el.querySelector("input");
      if (inp) inp.disabled = true;
      if (idx === q.answerIndex) el.classList.add("opt-correct");
      if (idx === val && val !== q.answerIndex) el.classList.add("opt-wrong");
    });

    if (val === q.answerIndex) {
      card.classList.add("correct");
      if (q.part === "cepat") cepatBenar++;
      else ceritaBenar++;
    } else {
      card.classList.add("wrong");
    }

    expEl.innerHTML = `<strong>Pembahasan:</strong> ${q.explanation}`;
    expEl.hidden = false;
  });

  const totalBenar = cepatBenar + ceritaBenar;
  const skor = Math.round((totalBenar / 20) * 100);

  // Simpan skor terbaik lokal
  const prevBest = Number(localStorage.getItem(BEST_SCORE_KEY) || -1);
  if (skor > prevBest) {
    localStorage.setItem(BEST_SCORE_KEY, String(skor));
    renderSkorTerbaik();
  }

  document.getElementById("submitQuizBtn").hidden = true;
  document.getElementById("retakeQuizBtn").hidden = false;

  const badgeText =
    skor >= 85 ? "LUAR BIASA" : skor >= 70 ? "BAGUS!" : "TERUS BERLATIH";
  const badgeClass = skor >= 70 ? "great" : "";
  const titleText =
    skor >= 85
      ? "Konsep Aljabar Sudah Kamu Kuasai!"
      : skor >= 70
        ? "Sedikit Lagi Menuju Nilai Sempurna!"
        : "Yuk Cek Pembahasan di Atas!";

  const resultPanel = document.getElementById("quizResultPanel");
  resultPanel.innerHTML = `
    <span class="result-badge ${badgeClass}">${badgeText}</span>
    <div class="result-score">${skor}</div>
    <h3 class="result-title">${titleText}</h3>
    <p class="result-desc">Kamu menjawab benar <strong>${totalBenar} dari 20 soal</strong>. Pembahasan lengkap sudah terbuka di tiap kartu soal.</p>
    <div class="result-breakdown">
      <div class="breakdown-card">
        <span class="breakdown-label">Soal Cepat</span>
        <span class="breakdown-val">${cepatBenar}/10</span>
      </div>
      <div class="breakdown-card">
        <span class="breakdown-label">Soal Cerita</span>
        <span class="breakdown-val">${ceritaBenar}/10</span>
      </div>
      <div class="breakdown-card">
        <span class="breakdown-label">Total Benar</span>
        <span class="breakdown-val">${totalBenar}/20</span>
      </div>
    </div>
    <p class="result-sync-note" id="resultSyncNote">Menyimpan nilai ke server...</p>
  `;
  resultPanel.hidden = false;

  renderMath(document.getElementById("quizForm"));
  resultPanel.scrollIntoView({ behavior: "smooth", block: "center" });

  // Kirim skor ke Google Apps Script (Kolom J: Skor Aljabar)
  const syncNote = document.getElementById("resultSyncNote");
  const sesi = ambilSesi();
  if (!sesi || !isUrlSiap()) {
    syncNote.textContent = "Nilai tersimpan di perangkat (Mode Lokal).";
    syncNote.style.color = "#b45309";
    return;
  }

  try {
    const res = await kirimPost({
      action: "save_score",
      siswa_id: sesi.siswa_id,
      token: sesi.token,
      materi: "aljabar",
      skor,
      total: 20,
      benar: totalBenar,
      cepat: cepatBenar,
      cerita: ceritaBenar,
    });
    if (res && res.ok) {
      const infoRata =
        res.rataRata !== "" && res.rataRata !== undefined
          ? ` | Rata-rata: ${res.rataRata}`
          : "";
      syncNote.textContent = `Nilai tercatat di Google Sheets! (Terbaik: ${res.terbaik ?? skor}${infoRata})`;
      tampilkanToast(`Skor ${skor} tersimpan!`, "success");
    } else {
      syncNote.textContent =
        "Nilai tersimpan di perangkat (sesi perlu diperbarui).";
      syncNote.style.color = "#b45309";
    }
  } catch {
    syncNote.textContent =
      "Gagal kirim ke server (offline). Nilai tetap aman di perangkat.";
    syncNote.style.color = "#b45309";
  }
}

function renderSkorTerbaik() {
  const best = localStorage.getItem(BEST_SCORE_KEY);
  document.getElementById("bestScorePill").textContent =
    best !== null ? `Skor Terbaik: ${best}` : "Skor Terbaik: Belum ada";
}
