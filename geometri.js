// =======================================================
// KONFIGURASI GOOGLE APPS SCRIPT (SAMAKAN DENGAN menu.js)
// =======================================================
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby97jJCSdu9C_I8UyF0KZswQGox16U-9s-e3yq2IpPKdvX6wwDlemlUDLQkHkcZoylV/exec";

const SESSION_KEY = "mathzone_session";
const LEGACY_NAME_KEY = "mathzone_asas1_siswa";
const BEST_SCORE_KEY = "mathzone_geometri_best";
const REQUEST_TIMEOUT_MS = 9000;

const CALC_PANELS = ["objek", "pythagoras", "sebangun", "transformasi"];
const calcState = {
  objek: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  pythagoras: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  sebangun: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  transformasi: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
};

const PYTH_TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
];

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
  pasangEventMiniPyth();
  pasangEventMiniTrans();
  pasangEventKuis();

  // Muat soal awal di semua 4 kalkulator latihan + kedua alat bantu
  CALC_PANELS.forEach((panel) => muatSoalKalkulator(panel));
  jalankanAlatPyth();
  gambarSimulasiTrans();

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
// UTILITAS MATEMATIKA, FORMATTING & DIAGRAM SVG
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

function fmtID(n) {
  const clean = Math.abs(n) < 1e-10 ? 0 : Number(Number(n).toFixed(4));
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 }).format(
    clean,
  );
}

function fmtRp(n) {
  return `Rp${fmtID(n)}`;
}

function fmtNumLatex(n) {
  const clean = Math.abs(n) < 1e-10 ? 0 : Number(Number(n).toFixed(4));
  if (Number.isInteger(clean)) return fmtID(clean);
  return String(clean).replace(".", "{,}");
}

function wrapSigned(n) {
  return n < 0 ? `(${n})` : `${n}`;
}

function simplifyRootVal(n) {
  let inside = Math.round(n);
  let outside = 1;
  for (let d = 2; d * d <= inside; d++) {
    while (inside % (d * d) === 0) {
      inside /= d * d;
      outside *= d;
    }
  }
  return { k: outside, r: inside };
}

function rootLatex(k, r) {
  if (r === 1) return `${k}`;
  if (k === 1) return `\\sqrt{${r}}`;
  return `${k}\\sqrt{${r}}`;
}

function pickTriple(maxHyp = 51) {
  const candidates = [];
  for (const [a, b, c] of PYTH_TRIPLES) {
    for (let k = 1; k <= 4; k++) {
      if (c * k <= maxHyp) {
        candidates.push([a * k, b * k, c * k]);
      }
    }
  }
  return pick(candidates);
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

function buildRightTriangleSvg(labelA, labelB, labelC) {
  return `
    <div class="geo-diagram-wrap">
      <svg class="geo-svg" viewBox="0 0 250 165" role="img" aria-label="Ilustrasi segitiga siku-siku">
        <polygon points="56,128 56,28 196,128" fill="#fff3c4" stroke="#fe5900" stroke-width="3" stroke-linejoin="round" />
        <path d="M56,114 L70,114 L70,128" fill="none" stroke="#432818" stroke-width="2.2" />
        <text x="46" y="83" text-anchor="end" font-size="13" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">${labelA}</text>
        <text x="126" y="149" text-anchor="middle" font-size="13" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">${labelB}</text>
        <text x="134" y="69" text-anchor="start" font-size="13" font-weight="700" fill="#d94b00" font-family="Fredoka, sans-serif">${labelC}</text>
      </svg>
    </div>
  `;
}

function buildParallelTriangleSvg(labelAD, labelDB, labelDE, labelBC) {
  return `
    <div class="geo-diagram-wrap">
      <svg class="geo-svg" viewBox="0 0 260 168" role="img" aria-label="Ilustrasi segitiga ABC dengan garis sejajar DE">
        <polygon points="130,22 44,136 216,136" fill="#fff8d6" stroke="#fe5900" stroke-width="2.8" stroke-linejoin="round" />
        <line x1="87" y1="79" x2="173" y2="79" stroke="#1d4ed8" stroke-width="2.8" />
        <polyline points="126,74 134,79 126,84" fill="none" stroke="#1d4ed8" stroke-width="2.2" />
        <polyline points="126,131 134,136 126,141" fill="none" stroke="#fe5900" stroke-width="2.2" />
        <text x="130" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">A</text>
        <text x="34" y="142" text-anchor="end" font-size="12" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">B</text>
        <text x="226" y="142" text-anchor="start" font-size="12" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">C</text>
        <text x="77" y="81" text-anchor="end" font-size="12" font-weight="700" fill="#1d4ed8" font-family="Fredoka, sans-serif">D</text>
        <text x="183" y="81" text-anchor="start" font-size="12" font-weight="700" fill="#1d4ed8" font-family="Fredoka, sans-serif">E</text>
        <text x="98" y="48" text-anchor="end" font-size="11.5" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">${labelAD}</text>
        <text x="58" y="109" text-anchor="end" font-size="11.5" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">${labelDB}</text>
        <text x="130" y="72" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1d4ed8" font-family="Fredoka, sans-serif">${labelDE}</text>
        <text x="130" y="155" text-anchor="middle" font-size="11.5" font-weight="700" fill="#d94b00" font-family="Fredoka, sans-serif">${labelBC}</text>
      </svg>
    </div>
  `;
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
// KALKULATOR LATIHAN DINAMIS (SEMUA 4 SESI)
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

  // Event tombol pilihan cepat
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
  if (spec.type === "choice") {
    const buttons = spec.choices
      .map(
        (c) =>
          `<button type="button" class="calc-choice-btn" data-val="${c.val}">${c.label}</button>`,
      )
      .join("");
    return (
      `<div class="calc-choice-row">${buttons}</div>` +
      (spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : "")
    );
  }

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

  if (spec.type === "pair") {
    return `
      <div class="calc-pair-row">
        ${spec.parens ? `<span class="coord-paren">(</span>` : ""}
        <div class="pair-field">
          <span class="calc-var-label">${spec.label1}</span>
          <span class="calc-inline-label">=</span>
          <input type="text" inputmode="decimal" class="calc-num-input" id="in-${panel}-v1" placeholder="?" autocomplete="off" aria-label="Nilai ${spec.label1}" />
        </div>
        ${spec.parens ? `<span class="calc-inline-label">,</span>` : ""}
        <div class="pair-field">
          <span class="calc-var-label">${spec.label2}</span>
          <span class="calc-inline-label">=</span>
          <input type="text" inputmode="decimal" class="calc-num-input" id="in-${panel}-v2" placeholder="?" autocomplete="off" aria-label="Nilai ${spec.label2}" />
        </div>
        ${spec.parens ? `<span class="coord-paren">)</span>` : ""}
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
  if (panel === "objek") {
    const m = mode === "semua" ? pick(["sudut", "datar", "ruang"]) : mode;
    if (m === "sudut") return genCalcSudut();
    if (m === "datar") return genCalcDatar();
    return genCalcRuang();
  }

  if (panel === "pythagoras") {
    const m = mode === "semua" ? pick(["miring", "tegak", "jenis"]) : mode;
    if (m === "miring") return genCalcPythMiring();
    if (m === "tegak") return genCalcPythTegak();
    return genCalcPythJenis();
  }

  if (panel === "sebangun") {
    const m =
      mode === "semua" ? pick(["bangun", "segitiga", "bayangan"]) : mode;
    if (m === "bangun") return genCalcSebangunBangun();
    if (m === "segitiga") return genCalcSebangunSegitiga();
    return genCalcSebangunBayangan();
  }

  // panel === "transformasi"
  const m =
    mode === "semua"
      ? pick(["refleksi", "translasi", "rotasi", "dilatasi"])
      : mode;
  if (m === "refleksi") return genCalcRefleksi();
  if (m === "translasi") return genCalcTranslasi();
  if (m === "rotasi") return genCalcRotasi();
  return genCalcDilatasi();
}

// --- Sesi 1: Objek Geometri & Pengukuran ---
function genCalcSudut() {
  const tipe = randInt(1, 3);
  if (tipe === 1) {
    const a = randInt(15, 75);
    const ans = 90 - a;
    return {
      promptHtml: `Sudut \\(\\angle A\\) dan \\(\\angle B\\) saling <strong>berpenyiku</strong>. Jika \\(\\angle A = ${a}^\\circ\\), berapa besar \\(\\angle B\\)?`,
      input: {
        type: "number",
        prefix: "\\(\\angle B =\\)",
        placeholder: "derajat",
        suffix: "\\(^\\circ\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan besar sudut terlebih dahulu.",
          };
        const explain = `Sudut berpenyiku berjumlah \\(90^\\circ\\): $$\\angle B = 90^\\circ - ${a}^\\circ = ${ans}^\\circ$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }
  if (tipe === 2) {
    const a = randInt(25, 155);
    const ans = 180 - a;
    return {
      promptHtml: `Sudut \\(\\angle P\\) dan \\(\\angle Q\\) saling <strong>berpelurus</strong>. Jika \\(\\angle P = ${a}^\\circ\\), berapa besar \\(\\angle Q\\)?`,
      input: {
        type: "number",
        prefix: "\\(\\angle Q =\\)",
        placeholder: "derajat",
        suffix: "\\(^\\circ\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan besar sudut terlebih dahulu.",
          };
        const explain = `Sudut berpelurus berjumlah \\(180^\\circ\\): $$\\angle Q = 180^\\circ - ${a}^\\circ = ${ans}^\\circ$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }

  const a = randInt(30, 75);
  const b = randInt(30, 80);
  const ans = 180 - a - b;
  return {
    promptHtml: `Pada \\(\\triangle ABC\\), diketahui \\(\\angle A = ${a}^\\circ\\) dan \\(\\angle B = ${b}^\\circ\\). Berapa besar \\(\\angle C\\)?`,
    input: {
      type: "number",
      prefix: "\\(\\angle C =\\)",
      placeholder: "derajat",
      suffix: "\\(^\\circ\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan besar sudut terlebih dahulu.",
        };
      const explain = `Jumlah sudut dalam segitiga \\(= 180^\\circ\\): $$\\angle C = 180^\\circ - (${a}^\\circ + ${b}^\\circ) = 180^\\circ - ${a + b}^\\circ = ${ans}^\\circ$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcDatar() {
  const tipe = randInt(1, 3);
  if (tipe === 1) {
    const a = 2 * randInt(4, 13);
    const t = randInt(5, 16);
    const ans = (a * t) / 2;
    return {
      promptHtml: `Sebuah segitiga memiliki alas \\(${a}\\text{ cm}\\) dan tinggi \\(${t}\\text{ cm}\\). Hitung <strong>luasnya</strong>:`,
      input: {
        type: "number",
        prefix: "\\(L =\\)",
        placeholder: "luas",
        suffix: "\\(\\text{cm}^2\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan nilai luas terlebih dahulu.",
          };
        const explain = `$$L = \\frac{1}{2} \\times ${a} \\times ${t} = ${a / 2} \\times ${t} = ${fmtID(ans)}\\text{ cm}^2$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }
  if (tipe === 2) {
    const a = randInt(6, 14);
    const b = a + 2 * randInt(2, 6);
    const t = randInt(4, 12);
    const ans = ((a + b) / 2) * t;
    return {
      promptHtml: `Sebuah trapesium memiliki sisi sejajar \\(${a}\\text{ cm}\\) dan \\(${b}\\text{ cm}\\), serta tinggi \\(${t}\\text{ cm}\\). Hitung <strong>luasnya</strong>:`,
      input: {
        type: "number",
        prefix: "\\(L =\\)",
        placeholder: "luas",
        suffix: "\\(\\text{cm}^2\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan nilai luas terlebih dahulu.",
          };
        const explain = `$$L = \\frac{${a} + ${b}}{2} \\times ${t} = ${(a + b) / 2} \\times ${t} = ${fmtID(ans)}\\text{ cm}^2$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }

  const r = pick([7, 14, 21]);
  const askArea = Math.random() < 0.55;
  const ans = askArea ? 22 * (r / 7) * r : 44 * (r / 7);
  return {
    promptHtml: `Sebuah lingkaran berjari-jari \\(r = ${r}\\text{ cm}\\) (gunakan \\(\\pi = \\frac{22}{7}\\)). Hitung <strong>${askArea ? "luas" : "keliling"}</strong> lingkaran tersebut:`,
    input: {
      type: "number",
      prefix: askArea ? "\\(L =\\)" : "\\(K =\\)",
      placeholder: askArea ? "luas" : "keliling",
      suffix: askArea ? "\\(\\text{cm}^2\\)" : "\\(\\text{cm}\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan jawaban angka terlebih dahulu.",
        };
      const explain = askArea
        ? `$$L = \\frac{22}{7} \\times ${r}^2 = 22 \\times ${r / 7} \\times ${r} = ${fmtID(ans)}\\text{ cm}^2$$`
        : `$$K = 2 \\times \\frac{22}{7} \\times ${r} = 44 \\times ${r / 7} = ${fmtID(ans)}\\text{ cm}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcRuang() {
  const tipe = randInt(1, 5);
  if (tipe === 1) {
    const s = randInt(3, 10);
    const askVol = Math.random() < 0.55;
    const ans = askVol ? s * s * s : 6 * s * s;
    return {
      promptHtml: `Sebuah kubus memiliki panjang rusuk \\(s = ${s}\\text{ cm}\\). Hitung <strong>${askVol ? "volume" : "luas permukaan"}</strong> kubus tersebut:`,
      input: {
        type: "number",
        prefix: askVol ? "\\(V =\\)" : "\\(L_p =\\)",
        placeholder: "angka",
        suffix: askVol ? "\\(\\text{cm}^3\\)" : "\\(\\text{cm}^2\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan jawaban angka terlebih dahulu.",
          };
        const explain = askVol
          ? `$$V = s^3 = ${s}^3 = ${fmtID(ans)}\\text{ cm}^3$$`
          : `$$L_p = 6s^2 = 6 \\times ${s}^2 = 6 \\times ${s * s} = ${fmtID(ans)}\\text{ cm}^2$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }
  if (tipe === 2) {
    const p = randInt(6, 12);
    const l = randInt(4, 8);
    const t = randInt(3, 9);
    const askVol = Math.random() < 0.55;
    const ans = askVol ? p * l * t : 2 * (p * l + p * t + l * t);
    return {
      promptHtml: `Sebuah balok berukuran \\(p = ${p}\\text{ cm}\\), \\(l = ${l}\\text{ cm}\\), dan \\(t = ${t}\\text{ cm}\\). Hitung <strong>${askVol ? "volume" : "luas permukaan"}</strong> balok:`,
      input: {
        type: "number",
        prefix: askVol ? "\\(V =\\)" : "\\(L_p =\\)",
        placeholder: "angka",
        suffix: askVol ? "\\(\\text{cm}^3\\)" : "\\(\\text{cm}^2\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan jawaban angka terlebih dahulu.",
          };
        const explain = askVol
          ? `$$V = ${p} \\times ${l} \\times ${t} = ${fmtID(ans)}\\text{ cm}^3$$`
          : `$$L_p = 2(${p * l} + ${p * t} + ${l * t}) = 2(${p * l + p * t + l * t}) = ${fmtID(ans)}\\text{ cm}^2$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }
  if (tipe === 3) {
    const r = pick([7, 14]);
    const t = randInt(5, 14);
    const ans = 22 * (r / 7) * r * t;
    return {
      promptHtml: `Sebuah tabung memiliki jari-jari \\(r = ${r}\\text{ cm}\\) dan tinggi \\(t = ${t}\\text{ cm}\\) (\\(\\pi = \\frac{22}{7}\\)). Hitung <strong>volumenya</strong>:`,
      input: {
        type: "number",
        prefix: "\\(V =\\)",
        placeholder: "volume",
        suffix: "\\(\\text{cm}^3\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan nilai volume terlebih dahulu.",
          };
        const explain = `$$V = \\frac{22}{7} \\times ${r}^2 \\times ${t} = 22 \\times ${r / 7} \\times ${r} \\times ${t} = ${fmtID(ans)}\\text{ cm}^3$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }
  if (tipe === 4) {
    const r = pick([7, 14]);
    const t = 3 * randInt(2, 6);
    const ans = 22 * (r / 7) * r * (t / 3);
    return {
      promptHtml: `Sebuah kerucut berjari-jari \\(r = ${r}\\text{ cm}\\) dan tinggi \\(t = ${t}\\text{ cm}\\) (\\(\\pi = \\frac{22}{7}\\)). Hitung <strong>volumenya</strong>:`,
      input: {
        type: "number",
        prefix: "\\(V =\\)",
        placeholder: "volume",
        suffix: "\\(\\text{cm}^3\\)",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan nilai volume terlebih dahulu.",
          };
        const explain = `$$V = \\frac{1}{3} \\times \\frac{22}{7} \\times ${r}^2 \\times ${t} = 22 \\times ${r / 7} \\times ${r} \\times ${t / 3} = ${fmtID(ans)}\\text{ cm}^3$$`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }

  const s = pick([6, 9, 12]);
  const t = randInt(5, 14);
  const ans = (s * s * t) / 3;
  return {
    promptHtml: `Sebuah limas memiliki alas berbentuk persegi dengan sisi \\(${s}\\text{ cm}\\) dan tinggi \\(${t}\\text{ cm}\\). Hitung <strong>volumenya</strong>:`,
    input: {
      type: "number",
      prefix: "\\(V =\\)",
      placeholder: "volume",
      suffix: "\\(\\text{cm}^3\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai volume terlebih dahulu.",
        };
      const explain = `$$V = \\frac{1}{3} \\times ${s}^2 \\times ${t} = \\frac{1}{3} \\times ${s * s} \\times ${t} = ${fmtID(ans)}\\text{ cm}^3$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 2: Teorema Pythagoras ---
function genCalcPythMiring() {
  const [a, b, c] = pickTriple(51);
  return {
    promptHtml: `Hitung panjang sisi miring (\\(c\\)) dari segitiga siku-siku berikut:${buildRightTriangleSvg(`${a} cm`, `${b} cm`, "c = ?")}`,
    input: {
      type: "number",
      prefix: "\\(c =\\)",
      placeholder: "panjang",
      suffix: "\\(\\text{cm}\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan panjang sisi miring terlebih dahulu.",
        };
      const explain = `$$c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}\\text{ cm}$$`;
      if (val === c)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcPythTegak() {
  const [a, b, c] = pickTriple(51);
  const askA = Math.random() < 0.5;
  const known = askA ? b : a;
  const ans = askA ? a : b;
  const lbl = askA ? "a" : "b";
  const svg = askA
    ? buildRightTriangleSvg("a = ?", `${b} cm`, `${c} cm`)
    : buildRightTriangleSvg(`${a} cm`, "b = ?", `${c} cm`);

  return {
    promptHtml: `Hitung panjang sisi siku-siku (\\(${lbl}\\)) dari segitiga siku-siku berikut:${svg}`,
    input: {
      type: "number",
      prefix: `\\(${lbl} =\\)`,
      placeholder: "panjang",
      suffix: "\\(\\text{cm}\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan panjang sisi siku-siku terlebih dahulu.",
        };
      const explain = `$$${lbl} = \\sqrt{${c}^2 - ${known}^2} = \\sqrt{${c * c} - ${known * known}} = \\sqrt{${ans * ans}} = ${ans}\\text{ cm}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function makeTriangleTripleByType() {
  const jenis = pick(["siku", "lancip", "tumpul"]);
  if (jenis === "siku") {
    const [a, b, c] = pickTriple(40);
    return { a, b, c, jenis: "siku", label: "Siku-siku" };
  }
  if (jenis === "lancip") {
    const pool = [
      [4, 5, 6],
      [5, 6, 7],
      [6, 7, 8],
      [5, 7, 8],
      [6, 8, 9],
      [7, 8, 9],
      [8, 9, 10],
      [7, 9, 11],
      [6, 9, 10],
      [8, 10, 11],
    ];
    const [a, b, c] = pick(pool);
    return { a, b, c, jenis: "lancip", label: "Lancip" };
  }

  const pool = [
    [3, 4, 6],
    [4, 5, 7],
    [5, 6, 9],
    [5, 7, 10],
    [6, 8, 11],
    [6, 7, 10],
    [7, 8, 12],
    [5, 8, 10],
    [4, 6, 8],
    [6, 9, 12],
  ];
  const [a, b, c] = pick(pool);
  return { a, b, c, jenis: "tumpul", label: "Tumpul" };
}

function genCalcPythJenis() {
  const t = makeTriangleTripleByType();
  const c2 = t.c * t.c;
  const ab2 = t.a * t.a + t.b * t.b;
  const sign =
    t.jenis === "siku" ? "=" : t.jenis === "lancip" ? "\\lt" : "\\gt";

  return {
    promptHtml: `Suatu segitiga memiliki panjang sisi \\(${t.a}\\text{ cm}\\), \\(${t.b}\\text{ cm}\\), dan \\(${t.c}\\text{ cm}\\). Jenis segitiga tersebut adalah:`,
    input: {
      type: "choice",
      choices: [
        { val: "lancip", label: "Lancip" },
        { val: "siku", label: "Siku-siku" },
        { val: "tumpul", label: "Tumpul" },
      ],
      hint: "Bandingkan kuadrat sisi terpanjang dengan jumlah kuadrat dua sisi lainnya.",
    },
    check(panel, st) {
      if (!st.selectedChoice) {
        return {
          status: "empty",
          message: "Pilih salah satu jenis segitiga terlebih dahulu.",
        };
      }
      const explain = `$$${t.c}^2 = ${c2} \quad\\text{vs}\quad ${t.a}^2 + ${t.b}^2 = ${t.a * t.a} + ${t.b * t.b} = ${ab2}$$Karena \\(${c2} ${sign} ${ab2}\\), segitiga ini adalah segitiga <strong>${t.label.toLowerCase()}</strong>.`;
      if (st.selectedChoice === t.jenis) {
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 3: Kesebangunan ---
function genCalcSebangunBangun() {
  const l1 = randInt(3, 8);
  const p1 = l1 + randInt(2, 6);
  const mult = pick([1.5, 2, 2.5, 3]);
  const evenL1 = mult % 1 !== 0 && l1 % 2 !== 0 ? l1 + 1 : l1;
  const evenP1 = mult % 1 !== 0 && p1 % 2 !== 0 ? p1 + 1 : p1;
  const l2 = evenL1 * mult;
  const p2 = evenP1 * mult;
  const askP2 = Math.random() < 0.5;
  const ans = askP2 ? p2 : l2;

  return {
    promptHtml: askP2
      ? `Dua persegi panjang saling sebangun. Persegi panjang kecil berukuran \\(${evenP1}\\text{ cm} \\times ${evenL1}\\text{ cm}\\). Jika lebar yang besar \\(${l2}\\text{ cm}\\), berapa <strong>panjangnya</strong>?`
      : `Dua persegi panjang saling sebangun. Persegi panjang kecil berukuran \\(${evenP1}\\text{ cm} \\times ${evenL1}\\text{ cm}\\). Jika panjang yang besar \\(${p2}\\text{ cm}\\), berapa <strong>lebarnya</strong>?`,
    input: {
      type: "number",
      prefix: askP2 ? "\\(p_2 =\\)" : "\\(l_2 =\\)",
      placeholder: "panjang",
      suffix: "\\(\\text{cm}\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan jawaban angka terlebih dahulu.",
        };
      const explain = askP2
        ? `$$\\frac{p_2}{${evenP1}} = \\frac{${l2}}{${evenL1}} \\implies p_2 = ${evenP1} \\times ${fmtNumLatex(mult)} = ${fmtNumLatex(ans)}\\text{ cm}$$`
        : `$$\\frac{l_2}{${evenL1}} = \\frac{${p2}}{${evenP1}} \\implies l_2 = ${evenL1} \\times ${fmtNumLatex(mult)} = ${fmtNumLatex(ans)}\\text{ cm}$$`;
      if (Math.abs(val - ans) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcSebangunSegitiga() {
  const [m, d] = pick([
    [1, 1],
    [2, 1],
    [1, 2],
    [3, 1],
    [3, 2],
    [2, 3],
  ]);
  const n = m + d;
  const u = randInt(2, 5);
  const v = randInt(2, 5);
  const AD = m * u;
  const DB = d * u;
  const AB = n * u;
  const DE = m * v;
  const BC = n * v;
  const askBC = Math.random() < 0.65;
  const ans = askBC ? BC : DE;
  const svg = buildParallelTriangleSvg(
    `${AD} cm`,
    `${DB} cm`,
    askBC ? `${DE} cm` : "?",
    askBC ? "?" : `${BC} cm`,
  );

  return {
    promptHtml: `Pada \\(\\triangle ABC\\) dengan \\(DE \\parallel BC\\), tentukan panjang <strong>\\(${askBC ? "BC" : "DE"}\\)</strong>:${svg}`,
    input: {
      type: "number",
      prefix: `\\(${askBC ? "BC" : "DE"} =\\)`,
      placeholder: "panjang",
      suffix: "\\(\\text{cm}\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan panjang ruas garis terlebih dahulu.",
        };
      const explain = askBC
        ? `\\(AB = ${AD} + ${DB} = ${AB}\\text{ cm}\\). $$\\frac{${AD}}{${AB}} = \\frac{${DE}}{BC} \\implies BC = \\frac{${AB} \\times ${DE}}{${AD}} = ${BC}\\text{ cm}$$`
        : `\\(AB = ${AD} + ${DB} = ${AB}\\text{ cm}\\). $$\\frac{${AD}}{${AB}} = \\frac{DE}{${BC}} \\implies DE = \\frac{${AD} \\times ${BC}}{${AB}} = ${DE}\\text{ cm}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> Ingat penyebutnya sisi utuh \\(AB = AD + DB\\): ${explain}`,
      };
    },
  };
}

function genCalcSebangunBayangan() {
  const t1 = pick([1.5, 2, 2.5, 3]);
  const b1 = pick([2, 3, 4]);
  const k = randInt(2, 6);
  const b2 = b1 * k;
  const t2 = Number((t1 * k).toFixed(2));

  return {
    promptHtml: `Sebatang tongkat setinggi \\(${fmtNumLatex(t1)}\\text{ m}\\) menghasilkan bayangan sepanjang \\(${b1}\\text{ m}\\). Pada saat yang sama, bayangan sebuah tiang adalah \\(${b2}\\text{ m}\\). Berapa tinggi tiang tersebut?`,
    input: {
      type: "number",
      prefix: "\\(t =\\)",
      placeholder: "tinggi",
      suffix: "\\(\\text{m}\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan tinggi tiang terlebih dahulu.",
        };
      const explain = `$$\\frac{${fmtNumLatex(t1)}}{t} = \\frac{${b1}}{${b2}} \\implies t = \\frac{${fmtNumLatex(t1)} \\times ${b2}}{${b1}} = ${fmtNumLatex(t2)}\\text{ m}$$`;
      if (Math.abs(val - t2) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 4: Transformasi Tunggal ---
function genCalcRefleksi() {
  let x = randNonZero(-6, 6);
  let y = randNonZero(-6, 6);
  while (Math.abs(x) === Math.abs(y)) y = randNonZero(-6, 6);

  const sub = pick(["sumbu_x", "sumbu_y", "yx", "y_neg_x", "x_h", "y_k"]);
  let xp = x;
  let yp = y;
  let desc = "";
  let explain = "";

  if (sub === "sumbu_x") {
    yp = -y;
    desc = "sumbu-\\(x\\)";
    explain = `Refleksi sumbu-\\(x\\): \\((x, y) \\mapsto (x, -y)\\), jadi \\((${x}, ${y}) \\mapsto (${xp}, ${yp})\\).`;
  } else if (sub === "sumbu_y") {
    xp = -x;
    desc = "sumbu-\\(y\\)";
    explain = `Refleksi sumbu-\\(y\\): \\((x, y) \\mapsto (-x, y)\\), jadi \\((${x}, ${y}) \\mapsto (${xp}, ${yp})\\).`;
  } else if (sub === "yx") {
    xp = y;
    yp = x;
    desc = "garis \\(y = x\\)";
    explain = `Refleksi garis \\(y = x\\): \\((x, y) \\mapsto (y, x)\\), jadi \\((${x}, ${y}) \\mapsto (${xp}, ${yp})\\).`;
  } else if (sub === "y_neg_x") {
    xp = -y;
    yp = -x;
    desc = "garis \\(y = -x\\)";
    explain = `Refleksi garis \\(y = -x\\): \\((x, y) \\mapsto (-y, -x)\\), jadi \\((${x}, ${y}) \\mapsto (${xp}, ${yp})\\).`;
  } else if (sub === "x_h") {
    let h = randNonZero(-3, 4);
    while (h === x) h = randNonZero(-3, 4);
    xp = 2 * h - x;
    yp = y;
    desc = `garis \\(x = ${h}\\)`;
    explain = `Refleksi \\(x = ${h}\\): \\(x' = 2(${h}) - ${wrapSigned(x)} = ${xp}\\), \\(y' = ${yp}\\). Jadi \\(A'(${xp}, ${yp})\\).`;
  } else {
    let k = randNonZero(-3, 4);
    while (k === y) k = randNonZero(-3, 4);
    xp = x;
    yp = 2 * k - y;
    desc = `garis \\(y = ${k}\\)`;
    explain = `Refleksi \\(y = ${k}\\): \\(x' = ${xp}\\), \\(y' = 2(${k}) - ${wrapSigned(y)} = ${yp}\\). Jadi \\(A'(${xp}, ${yp})\\).`;
  }

  return {
    promptHtml: `Tentukan koordinat bayangan titik \\(A(${x},\\; ${y})\\) setelah <strong>refleksi</strong> terhadap ${desc}:`,
    input: {
      type: "pair",
      label1: "x'",
      label2: "y'",
      parens: true,
      hint: "Tulis tanda minus (-) jika koordinatnya negatif.",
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
          message: "Isi kedua koordinat x' dan y' terlebih dahulu.",
        };
      if (ux === xp && uy === yp)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcTranslasi() {
  const x = randInt(-6, 6);
  const y = randInt(-6, 6);
  const a = randNonZero(-6, 6);
  const b = randNonZero(-6, 6);
  const xp = x + a;
  const yp = y + b;

  return {
    promptHtml: `Tentukan koordinat bayangan titik \\(A(${x},\\; ${y})\\) setelah <strong>translasi</strong> oleh:<div class="calc-expr">$$T = \\begin{pmatrix} ${a} \\\\ ${b} \\end{pmatrix}$$</div>`,
    input: { type: "pair", label1: "x'", label2: "y'", parens: true },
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
          message: "Isi kedua koordinat x' dan y' terlebih dahulu.",
        };
      const explain = `$$A' = (${x} + ${wrapSigned(a)},\\; ${y} + ${wrapSigned(b)}) = (${xp},\\; ${yp})$$`;
      if (ux === xp && uy === yp)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcRotasi() {
  let x = randNonZero(-6, 6);
  let y = randNonZero(-6, 6);
  while (Math.abs(x) === Math.abs(y)) y = randNonZero(-6, 6);

  const sub = pick(["p90", "m90", "180"]);
  let xp = x;
  let yp = y;
  let label = "";
  let rule = "";

  if (sub === "p90") {
    xp = -y;
    yp = x;
    label = "\\(+90^\\circ\\) (berlawanan arah jarum jam)";
    rule = "(x, y) \\mapsto (-y, x)";
  } else if (sub === "m90") {
    xp = y;
    yp = -x;
    label = "\\(-90^\\circ\\) (searah jarum jam)";
    rule = "(x, y) \\mapsto (y, -x)";
  } else {
    xp = -x;
    yp = -y;
    label = "\\(180^\\circ\\)";
    rule = "(x, y) \\mapsto (-x, -y)";
  }

  return {
    promptHtml: `Tentukan bayangan titik \\(A(${x},\\; ${y})\\) setelah <strong>rotasi</strong> berpusat di \\(O(0, 0)\\) sebesar ${label}:`,
    input: { type: "pair", label1: "x'", label2: "y'", parens: true },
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
          message: "Isi kedua koordinat x' dan y' terlebih dahulu.",
        };
      const explain = `Aturan rotasi: \\(${rule}\\), maka \\(A(${x}, ${y}) \\mapsto A'(${xp}, ${yp})\\).`;
      if (ux === xp && uy === yp)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcDilatasi() {
  const k = pick([-3, -2, 0.5, 2, 3, 4]);
  const x = k === 0.5 ? 2 * randNonZero(-5, 5) : randNonZero(-5, 5);
  const y = k === 0.5 ? 2 * randNonZero(-5, 5) : randNonZero(-5, 5);
  const xp = Number((k * x).toFixed(2));
  const yp = Number((k * y).toFixed(2));
  const kLatex = k === 0.5 ? "\\frac{1}{2}" : `${k}`;

  return {
    promptHtml: `Tentukan bayangan titik \\(A(${x},\\; ${y})\\) setelah <strong>dilatasi</strong> \\(\\left[O,\\; ${kLatex}\\right]\\):`,
    input: { type: "pair", label1: "x'", label2: "y'", parens: true },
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
          message: "Isi kedua koordinat x' dan y' terlebih dahulu.",
        };
      const explain = `$$A' = (${kLatex} \\times ${wrapSigned(x)},\\; ${kLatex} \\times ${wrapSigned(y)}) = (${xp},\\; ${yp})$$`;
      if (Math.abs(ux - xp) < 1e-6 && Math.abs(uy - yp) < 1e-6) {
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// =======================================================
// ALAT BANTU 1: HITUNG CEPAT PYTHAGORAS (SESI 2)
// =======================================================
function pasangEventMiniPyth() {
  const modeEl = document.getElementById("pyth-mode");
  const l1El = document.getElementById("pyth-l1");
  const v1El = document.getElementById("pyth-v1");
  const v2El = document.getElementById("pyth-v2");
  const btn = document.getElementById("pyth-calc-btn");

  modeEl.addEventListener("change", () => {
    if (modeEl.value === "c") {
      l1El.innerHTML = "Sisi \\(a\\)";
    } else {
      l1El.innerHTML = "Sisi miring \\(c\\)";
      if (Number(v1El.value) <= Number(v2El.value)) {
        v1El.value = "10";
        v2El.value = "8";
      }
    }
    renderMath(l1El);
    jalankanAlatPyth();
  });

  btn.addEventListener("click", jalankanAlatPyth);
  [v1El, v2El].forEach((el) => {
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        jalankanAlatPyth();
      }
    });
  });
}

function jalankanAlatPyth() {
  const mode = document.getElementById("pyth-mode").value;
  const v1 = Number(document.getElementById("pyth-v1").value);
  const v2 = Number(document.getElementById("pyth-v2").value);
  const out = document.getElementById("pyth-out");

  out.classList.remove("err");
  if (!Number.isFinite(v1) || !Number.isFinite(v2) || v1 <= 0 || v2 <= 0) {
    out.classList.add("err");
    out.textContent =
      "Masukkan panjang sisi berupa angka positif lebih dari 0.";
    return;
  }

  if (mode === "a" && v1 <= v2) {
    out.classList.add("err");
    out.textContent =
      "Untuk mencari sisi siku (a), sisi miring (c) harus lebih panjang dari sisi b.";
    return;
  }

  const sq = mode === "c" ? v1 * v1 + v2 * v2 : v1 * v1 - v2 * v2;
  const val = Math.sqrt(sq);
  const isIntSq = Number.isInteger(sq) && sq > 0;
  let hasilLatex = `\\(${fmtNumLatex(val)}\\)`;
  if (isIntSq) {
    const { k, r } = simplifyRootVal(sq);
    hasilLatex =
      r === 1
        ? `\\(\\sqrt{${sq}} = ${k}\\)`
        : `\\(\\sqrt{${sq}} = ${rootLatex(k, r)} \\approx ${fmtNumLatex(val)}\\)`;
  } else {
    hasilLatex = `\\(\\sqrt{${fmtNumLatex(sq)}} \\approx ${fmtNumLatex(val)}\\)`;
  }

  if (mode === "c") {
    out.innerHTML = `<strong>Sisi miring:</strong> \\(c = \\sqrt{${fmtNumLatex(v1)}^2 + ${fmtNumLatex(v2)}^2} = \\) ${hasilLatex}`;
  } else {
    out.innerHTML = `<strong>Sisi siku:</strong> \\(a = \\sqrt{${fmtNumLatex(v1)}^2 - ${fmtNumLatex(v2)}^2} = \\) ${hasilLatex}`;
  }
  renderMath(out);
}

// =======================================================
// ALAT BANTU 2: SIMULATOR VISUAL TRANSFORMASI (SESI 4)
// =======================================================
function pasangEventMiniTrans() {
  const typeEl = document.getElementById("trans-type");
  const p1Wrap = document.getElementById("trans-p1-wrap");
  const p2Wrap = document.getElementById("trans-p2-wrap");
  const p1Label = document.getElementById("trans-p1-label");
  const p1Input = document.getElementById("trans-p1");

  const syncFields = () => {
    const t = typeEl.value;
    if (t === "trans") {
      p1Wrap.hidden = false;
      p2Wrap.hidden = false;
      p1Label.innerHTML = "\\(a\\)";
      p1Input.value = "2";
    } else if (t === "dil") {
      p1Wrap.hidden = false;
      p2Wrap.hidden = true;
      p1Label.innerHTML = "\\(k\\)";
      p1Input.value = "2";
    } else {
      p1Wrap.hidden = true;
      p2Wrap.hidden = true;
    }
    renderMath(p1Label);
    gambarSimulasiTrans();
  };

  typeEl.addEventListener("change", syncFields);
  document
    .getElementById("trans-sim-btn")
    .addEventListener("click", gambarSimulasiTrans);
  ["trans-x", "trans-y", "trans-p1", "trans-p2"].forEach((id) => {
    document.getElementById(id).addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        gambarSimulasiTrans();
      }
    });
  });
}

function gambarSimulasiTrans() {
  const x = Number(document.getElementById("trans-x").value);
  const y = Number(document.getElementById("trans-y").value);
  const type = document.getElementById("trans-type").value;
  const p1 = Number(document.getElementById("trans-p1").value);
  const p2 = Number(document.getElementById("trans-p2").value);
  const svg = document.getElementById("trans-svg");
  const out = document.getElementById("trans-out");

  out.classList.remove("err");
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    Math.abs(x) > 6 ||
    Math.abs(y) > 6
  ) {
    out.classList.add("err");
    out.textContent = "Masukkan koordinat awal x dan y antara -6 sampai 6.";
    return;
  }

  let xp = x;
  let yp = y;
  let judul = "";
  let rumus = "";

  if (type === "ref_x") {
    yp = -y;
    judul = "Refleksi terhadap sumbu-\\(x\\)";
    rumus = `(x, y) \\mapsto (x, -y) \\implies A'(${xp}, ${yp})`;
  } else if (type === "ref_y") {
    xp = -x;
    judul = "Refleksi terhadap sumbu-\\(y\\)";
    rumus = `(x, y) \\mapsto (-x, y) \\implies A'(${xp}, ${yp})`;
  } else if (type === "ref_yx") {
    xp = y;
    yp = x;
    judul = "Refleksi terhadap garis \\(y = x\\)";
    rumus = `(x, y) \\mapsto (y, x) \\implies A'(${xp}, ${yp})`;
  } else if (type === "trans") {
    if (!Number.isFinite(p1) || !Number.isFinite(p2)) {
      out.classList.add("err");
      out.textContent = "Masukkan nilai geser a dan b yang valid.";
      return;
    }
    xp = x + p1;
    yp = y + p2;
    judul = `Translasi \\(T = \\begin{pmatrix} ${p1} \\\\ ${p2} \\end{pmatrix}\\)`;
    rumus = `(${x} + ${wrapSigned(p1)},\\; ${y} + ${wrapSigned(p2)}) = A'(${xp}, ${yp})`;
  } else if (type === "rot_p90") {
    xp = -y;
    yp = x;
    judul = "Rotasi \\(+90^\\circ\\) pusat \\(O(0, 0)\\)";
    rumus = `(x, y) \\mapsto (-y, x) \\implies A'(${xp}, ${yp})`;
  } else if (type === "rot_m90") {
    xp = y;
    yp = -x;
    judul = "Rotasi \\(-90^\\circ\\) pusat \\(O(0, 0)\\)";
    rumus = `(x, y) \\mapsto (y, -x) \\implies A'(${xp}, ${yp})`;
  } else if (type === "rot_180") {
    xp = -x;
    yp = -y;
    judul = "Rotasi \\(180^\\circ\\) pusat \\(O(0, 0)\\)";
    rumus = `(x, y) \\mapsto (-x, -y) \\implies A'(${xp}, ${yp})`;
  } else {
    if (!Number.isFinite(p1) || p1 === 0) {
      out.classList.add("err");
      out.textContent = "Masukkan faktor skala k tidak sama dengan 0.";
      return;
    }
    xp = Number((p1 * x).toFixed(2));
    yp = Number((p1 * y).toFixed(2));
    judul = `Dilatasi \\([O,\\; ${p1}]\\)`;
    rumus = `(${p1} \\times ${wrapSigned(x)},\\; ${p1} \\times ${wrapSigned(y)}) = A'(${fmtNumLatex(xp)}, ${fmtNumLatex(yp)})`;
  }

  // Skala bidang Cartesius otomatis menyesuaikan kedua titik
  const cx = 140;
  const cy = 140;
  const maxR = 112;
  const rawMax = Math.max(
    5,
    Math.abs(x),
    Math.abs(y),
    Math.abs(xp),
    Math.abs(yp),
  );
  const range = rawMax <= 6 ? 6 : Math.ceil(rawMax) + 1;
  const step = range <= 8 ? 1 : range <= 16 ? 2 : 5;
  const scale = maxR / range;
  const toSvgX = (vx) => cx + vx * scale;
  const toSvgY = (vy) => cy - vy * scale;

  const parts = [];
  parts.push(`
    <defs>
      <marker id="axisArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0,1 L10,5 L0,9 z" fill="#7b533b" />
      </marker>
      <marker id="moveArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0,1 L10,5 L0,9 z" fill="#fe5900" />
      </marker>
    </defs>
  `);

  // Grid tipis
  const maxTick = Math.floor(range / step) * step;
  for (let v = -maxTick; v <= maxTick; v += step) {
    const sx = toSvgX(v);
    const sy = toSvgY(v);
    parts.push(
      `<line x1="${sx}" y1="22" x2="${sx}" y2="258" stroke="#f0e4b6" stroke-width="1" />`,
    );
    parts.push(
      `<line x1="22" y1="${sy}" x2="258" y2="${sy}" stroke="#f0e4b6" stroke-width="1" />`,
    );
  }

  // Sumbu X dan Y
  parts.push(
    `<line x1="16" y1="${cy}" x2="264" y2="${cy}" stroke="#7b533b" stroke-width="1.8" marker-end="url(#axisArrow)" />`,
  );
  parts.push(
    `<line x1="${cx}" y1="264" x2="${cx}" y2="16" stroke="#7b533b" stroke-width="1.8" marker-end="url(#axisArrow)" />`,
  );
  parts.push(
    `<text x="268" y="${cy + 4}" font-size="11" font-weight="700" fill="#7b533b">x</text>`,
  );
  parts.push(
    `<text x="${cx + 6}" y="14" font-size="11" font-weight="700" fill="#7b533b">y</text>`,
  );

  // Angka skala (hindari menumpuk)
  const labelStep = range <= 7 ? 2 : range <= 14 ? 4 : 5;
  for (let v = -maxTick; v <= maxTick; v += labelStep) {
    if (v === 0) continue;
    const sx = toSvgX(v);
    const sy = toSvgY(v);
    parts.push(
      `<text x="${sx}" y="${cy + 13}" text-anchor="middle" font-size="9" fill="#9a6b4d">${v}</text>`,
    );
    parts.push(
      `<text x="${cx - 6}" y="${sy + 3}" text-anchor="end" font-size="9" fill="#9a6b4d">${v}</text>`,
    );
  }

  // Garis bantu cermin / rotasi / dilatasi / translasi
  const ax = toSvgX(x);
  const ay = toSvgY(y);
  const bx = toSvgX(xp);
  const by = toSvgY(yp);

  if (type === "ref_x") {
    parts.push(
      `<line x1="20" y1="${cy}" x2="260" y2="${cy}" stroke="#1e8e3e" stroke-width="2.6" stroke-dasharray="6 4" />`,
    );
  } else if (type === "ref_y") {
    parts.push(
      `<line x1="${cx}" y1="20" x2="${cx}" y2="260" stroke="#1e8e3e" stroke-width="2.6" stroke-dasharray="6 4" />`,
    );
  } else if (type === "ref_yx") {
    parts.push(
      `<line x1="${toSvgX(-range)}" y1="${toSvgY(-range)}" x2="${toSvgX(range)}" y2="${toSvgY(range)}" stroke="#1e8e3e" stroke-width="2.2" stroke-dasharray="6 4" />`,
    );
  }

  const samePoint = Math.abs(x - xp) < 1e-6 && Math.abs(y - yp) < 1e-6;
  if (!samePoint) {
    if (type === "rot_p90" || type === "rot_m90" || type === "rot_180") {
      const rPx = Math.hypot(ax - cx, ay - cy);
      parts.push(
        `<line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}" stroke="#93c5fd" stroke-width="1.6" stroke-dasharray="4 3" />`,
      );
      parts.push(
        `<line x1="${cx}" y1="${cy}" x2="${bx}" y2="${by}" stroke="#fdba74" stroke-width="1.6" stroke-dasharray="4 3" />`,
      );
      if (rPx > 4) {
        const sweep = type === "rot_m90" ? 1 : 0;
        parts.push(
          `<path d="M${ax},${ay} A${rPx},${rPx} 0 0,${sweep} ${bx},${by}" fill="none" stroke="#fe5900" stroke-width="2" stroke-dasharray="4 3" />`,
        );
      }
    } else if (type === "dil") {
      parts.push(
        `<line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}" stroke="#93c5fd" stroke-width="1.6" stroke-dasharray="4 3" />`,
      );
      parts.push(
        `<line x1="${cx}" y1="${cy}" x2="${bx}" y2="${by}" stroke="#fdba74" stroke-width="1.6" stroke-dasharray="4 3" />`,
      );
    } else if (type === "trans") {
      parts.push(
        `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#fe5900" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#moveArrow)" />`,
      );
    } else {
      parts.push(
        `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#7b533b" stroke-width="1.6" stroke-dasharray="4 3" />`,
      );
    }
  }

  // Fungsi penempatan label titik agar tidak keluar tepi
  const placeLabel = (px, py, text, fill) => {
    const anchor = px > 195 ? "end" : "start";
    const dx = px > 195 ? -9 : 9;
    const dy = py < 34 ? 15 : -9;
    return `<text x="${px + dx}" y="${py + dy}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="${fill}" stroke="#fffef6" stroke-width="3.5" paint-order="stroke">${text}</text>`;
  };

  if (samePoint) {
    parts.push(
      `<circle cx="${ax}" cy="${ay}" r="7.5" fill="#1d4ed8" stroke="#fff" stroke-width="1.8" />`,
    );
    parts.push(`<circle cx="${bx}" cy="${by}" r="3.8" fill="#fe5900" />`);
    parts.push(placeLabel(ax, ay, `A=A'(${fmtID(x)},${fmtID(y)})`, "#432818"));
  } else {
    parts.push(
      `<circle cx="${ax}" cy="${ay}" r="6" fill="#1d4ed8" stroke="#fff" stroke-width="1.8" />`,
    );
    parts.push(
      `<circle cx="${bx}" cy="${by}" r="6" fill="#fe5900" stroke="#fff" stroke-width="1.8" />`,
    );
    parts.push(placeLabel(ax, ay, `A(${fmtID(x)},${fmtID(y)})`, "#1d4ed8"));
    parts.push(placeLabel(bx, by, `A'(${fmtID(xp)},${fmtID(yp)})`, "#d94b00"));
  }

  svg.innerHTML = parts.join("");

  out.innerHTML =
    `<div><strong>${judul}</strong></div>` +
    `<div>\\(${rumus}\\)</div>` +
    `<div class="sim-legend">` +
    `<span class="legend-dot orig">Titik Awal A</span>` +
    `<span class="legend-dot img">Bayangan A'</span>` +
    `</div>`;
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
  tampilkanToast("Paket 20 soal Geometri baru sudah siap!", "success");
}

function buatPaketKuis() {
  const cepat = [
    qCepat1Sudut(),
    qCepat2Datar(),
    qCepat3Ruang(),
    qCepat4PythSisi(),
    qCepat5PythJenis(),
    qCepat6Sebangun(),
    qCepat7Refleksi(),
    qCepat8Translasi(),
    qCepat9Rotasi(),
    qCepat10Dilatasi(),
  ];

  const cerita = [
    qCerita11Kolam(),
    qCerita12DrumTabung(),
    qCerita13TanggaPyth(),
    qCerita14KapalPyth(),
    qCerita15LayanganPyth(),
    qCerita16Bayangan(),
    qCerita17FotoBingkai(),
    qCerita18Sungai(),
    qCerita19TranslasiPeta(),
    qCerita20DilatasiLuas(),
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
          ${q.diagram ? q.diagram : ""}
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
function qCepat1Sudut() {
  if (Math.random() < 0.5) {
    const x = randInt(20, 65);
    const b = 180 - 2 * x;
    const mcq = buildMcq(
      { key: `${x}`, latex: `\\(${x}^\\circ\\)` },
      [
        { key: `${2 * x}`, latex: `\\(${2 * x}^\\circ\\)` },
        { key: `${b}`, latex: `\\(${b}^\\circ\\)` },
        { key: `${x + 10}`, latex: `\\(${x + 10}^\\circ\\)` },
        {
          key: `${Math.max(10, x - 10)}`,
          latex: `\\(${Math.max(10, x - 10)}^\\circ\\)`,
        },
      ],
      (g) => ({ key: `${x + g * 5}`, latex: `\\(${x + g * 5}^\\circ\\)` }),
    );

    return {
      topic: "Objek Geometri",
      stem: `Dua sudut saling berpelurus memiliki besar \\(2x\\) dan \\(${b}^\\circ\\). Nilai \\(x\\) adalah...`,
      expr: null,
      ...mcq,
      explanation: `\\(2x + ${b}^\\circ = 180^\\circ \\implies 2x = ${2 * x}^\\circ \\implies x = ${x}^\\circ\\).`,
    };
  }

  const a = randInt(35, 70);
  const b = randInt(35, 75);
  const c = 180 - a - b;
  const mcq = buildMcq(
    { key: `${c}`, latex: `\\(${c}^\\circ\\)` },
    [
      { key: `${c + 10}`, latex: `\\(${c + 10}^\\circ\\)` },
      {
        key: `${Math.max(10, c - 10)}`,
        latex: `\\(${Math.max(10, c - 10)}^\\circ\\)`,
      },
      { key: `${a + b}`, latex: `\\(${a + b}^\\circ\\)` },
      { key: `${c + 15}`, latex: `\\(${c + 15}^\\circ\\)` },
    ],
    (g) => ({ key: `${c + g * 5}`, latex: `\\(${c + g * 5}^\\circ\\)` }),
  );

  return {
    topic: "Objek Geometri",
    stem: `Pada \\(\\triangle ABC\\), jika \\(\\angle A = ${a}^\\circ\\) dan \\(\\angle B = ${b}^\\circ\\), besar \\(\\angle C\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(\\angle C = 180^\\circ - (${a}^\\circ + ${b}^\\circ) = 180^\\circ - ${a + b}^\\circ = ${c}^\\circ\\).`,
  };
}

function qCepat2Datar() {
  if (Math.random() < 0.5) {
    const a = randInt(6, 14);
    const b = a + 2 * randInt(2, 5);
    const t = randInt(4, 12);
    const ans = ((a + b) / 2) * t;
    const mcq = buildMcq(
      { key: `${ans}`, latex: `${fmtID(ans)} cm²` },
      [
        { key: `${(a + b) * t}`, latex: `${fmtID((a + b) * t)} cm²` },
        { key: `${ans + t}`, latex: `${fmtID(ans + t)} cm²` },
        {
          key: `${Math.max(10, ans - t)}`,
          latex: `${fmtID(Math.max(10, ans - t))} cm²`,
        },
        { key: `${a * t}`, latex: `${fmtID(a * t)} cm²` },
      ],
      (g) => ({ key: `${ans + g * 6}`, latex: `${fmtID(ans + g * 6)} cm²` }),
    );

    return {
      topic: "Objek Geometri",
      stem: `Luas trapesium dengan sisi sejajar \\(${a}\\text{ cm}\\) dan \\(${b}\\text{ cm}\\) serta tinggi \\(${t}\\text{ cm}\\) adalah...`,
      expr: null,
      ...mcq,
      explanation: `\\(L = \\frac{${a} + ${b}}{2} \\times ${t} = ${(a + b) / 2} \\times ${t} = ${fmtID(ans)}\\text{ cm}^2\\).`,
    };
  }

  const r = pick([7, 14, 21]);
  const ans = 22 * (r / 7) * r;
  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} cm²` },
    [
      { key: `${44 * (r / 7)}`, latex: `${fmtID(44 * (r / 7))} cm²` },
      { key: `${ans + 154}`, latex: `${fmtID(ans + 154)} cm²` },
      {
        key: `${Math.max(44, ans - 154)}`,
        latex: `${fmtID(Math.max(44, ans - 154))} cm²`,
      },
      { key: `${2 * ans}`, latex: `${fmtID(2 * ans)} cm²` },
    ],
    (g) => ({ key: `${ans + g * 44}`, latex: `${fmtID(ans + g * 44)} cm²` }),
  );

  return {
    topic: "Objek Geometri",
    stem: `Luas lingkaran dengan jari-jari \\(${r}\\text{ cm}\\) (\\(\\pi = \\frac{22}{7}\\)) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(L = \\frac{22}{7} \\times ${r}^2 = 22 \\times ${r / 7} \\times ${r} = ${fmtID(ans)}\\text{ cm}^2\\).`,
  };
}

function qCepat3Ruang() {
  const tipe = randInt(1, 3);
  if (tipe === 1) {
    const r = pick([7, 14]);
    const t = randInt(5, 12);
    const ans = 22 * (r / 7) * r * t;
    const mcq = buildMcq(
      { key: `${ans}`, latex: `${fmtID(ans)} cm³` },
      [
        {
          key: `${Math.round(ans / 3)}`,
          latex: `${fmtID(Math.round(ans / 3))} cm³`,
        },
        { key: `${ans + 154}`, latex: `${fmtID(ans + 154)} cm³` },
        {
          key: `${Math.max(154, ans - 154)}`,
          latex: `${fmtID(Math.max(154, ans - 154))} cm³`,
        },
        {
          key: `${2 * 22 * (r / 7) * t}`,
          latex: `${fmtID(2 * 22 * (r / 7) * t)} cm³`,
        },
      ],
      (g) => ({
        key: `${ans + g * 308}`,
        latex: `${fmtID(ans + g * 308)} cm³`,
      }),
    );

    return {
      topic: "Objek Geometri",
      stem: `Volume tabung dengan \\(r = ${r}\\text{ cm}\\) dan \\(t = ${t}\\text{ cm}\\) (\\(\\pi = \\frac{22}{7}\\)) adalah...`,
      expr: null,
      ...mcq,
      explanation: `\\(V = \\pi r^2 t = \\frac{22}{7} \\times ${r}^2 \\times ${t} = ${fmtID(ans)}\\text{ cm}^3\\).`,
    };
  }
  if (tipe === 2) {
    const r = pick([7, 14]);
    const t = 3 * randInt(2, 6);
    const ans = 22 * (r / 7) * r * (t / 3);
    const mcq = buildMcq(
      { key: `${ans}`, latex: `${fmtID(ans)} cm³` },
      [
        { key: `${ans * 3}`, latex: `${fmtID(ans * 3)} cm³` },
        { key: `${ans + 154}`, latex: `${fmtID(ans + 154)} cm³` },
        {
          key: `${Math.max(154, ans - 154)}`,
          latex: `${fmtID(Math.max(154, ans - 154))} cm³`,
        },
        {
          key: `${Math.round(ans / 2)}`,
          latex: `${fmtID(Math.round(ans / 2))} cm³`,
        },
      ],
      (g) => ({
        key: `${ans + g * 200}`,
        latex: `${fmtID(ans + g * 200)} cm³`,
      }),
    );

    return {
      topic: "Objek Geometri",
      stem: `Volume kerucut dengan \\(r = ${r}\\text{ cm}\\) dan \\(t = ${t}\\text{ cm}\\) (\\(\\pi = \\frac{22}{7}\\)) adalah...`,
      expr: null,
      ...mcq,
      explanation: `\\(V = \\frac{1}{3} \\times \\frac{22}{7} \\times ${r}^2 \\times ${t} = ${fmtID(ans)}\\text{ cm}^3\\).`,
    };
  }

  const s = randInt(4, 12);
  const ans = 6 * s * s;
  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} cm²` },
    [
      { key: `${s * s * s}`, latex: `${fmtID(s * s * s)} cm²` },
      { key: `${4 * s * s}`, latex: `${fmtID(4 * s * s)} cm²` },
      { key: `${ans + s * s}`, latex: `${fmtID(ans + s * s)} cm²` },
      {
        key: `${ans - 2 * s}`,
        latex: `${fmtID(Math.max(10, ans - 2 * s))} cm²`,
      },
    ],
    (g) => ({ key: `${ans + g * 12}`, latex: `${fmtID(ans + g * 12)} cm²` }),
  );

  return {
    topic: "Objek Geometri",
    stem: `Luas permukaan sebuah kubus yang panjang rusuknya \\(${s}\\text{ cm}\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(L_p = 6s^2 = 6 \\times ${s}^2 = 6 \\times ${s * s} = ${fmtID(ans)}\\text{ cm}^2\\).`,
  };
}

function qCepat4PythSisi() {
  const [a, b, c] = pickTriple(51);
  const askHyp = Math.random() < 0.5;
  const ans = askHyp ? c : b;
  const diagram = askHyp
    ? buildRightTriangleSvg(`${a} cm`, `${b} cm`, "c = ?")
    : buildRightTriangleSvg(`${a} cm`, "b = ?", `${c} cm`);

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} cm` },
    [
      { key: `${ans + 1}`, latex: `${ans + 1} cm` },
      { key: `${Math.max(1, ans - 1)}`, latex: `${Math.max(1, ans - 1)} cm` },
      { key: `${ans + 2}`, latex: `${ans + 2} cm` },
      { key: `${Math.max(2, ans - 2)}`, latex: `${Math.max(2, ans - 2)} cm` },
    ],
    (g) => ({ key: `${ans + g + 2}`, latex: `${ans + g + 2} cm` }),
  );

  return {
    topic: "Pythagoras",
    stem: askHyp
      ? `Panjang sisi miring \\(c\\) pada segitiga siku-siku berikut adalah...`
      : `Panjang sisi siku-siku \\(b\\) pada segitiga siku-siku berikut adalah...`,
    diagram,
    expr: null,
    ...mcq,
    explanation: askHyp
      ? `\\(c = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ cm}\\).`
      : `\\(b = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ cm}\\).`,
  };
}

function qCepat5PythJenis() {
  const t = makeTriangleTripleByType();
  const c2 = t.c * t.c;
  const ab2 = t.a * t.a + t.b * t.b;
  const sign =
    t.jenis === "siku" ? "=" : t.jenis === "lancip" ? "\\lt" : "\\gt";
  const all = [
    { key: "siku", latex: "Segitiga siku-siku" },
    { key: "lancip", latex: "Segitiga lancip" },
    { key: "tumpul", latex: "Segitiga tumpul" },
    { key: "invalid", latex: "Tidak dapat membentuk segitiga" },
  ];
  const correctObj = all.find((x) => x.key === t.jenis);
  const mcq = buildMcq(
    correctObj,
    all.filter((x) => x.key !== t.jenis),
    (g) => ({ key: `x${g}`, latex: `Lainnya ${g}` }),
  );

  return {
    topic: "Pythagoras",
    stem: `Segitiga dengan panjang sisi \\(${t.a}\\text{ cm}\\), \\(${t.b}\\text{ cm}\\), dan \\(${t.c}\\text{ cm}\\) termasuk jenis...`,
    expr: null,
    ...mcq,
    explanation: `\\(${t.c}^2 = ${c2}\\) dan \\(${t.a}^2 + ${t.b}^2 = ${ab2}\\). Karena \\(${c2} ${sign} ${ab2}\\), termasuk <strong>${correctObj.latex.toLowerCase()}</strong>.`,
  };
}

function qCepat6Sebangun() {
  const [m, d] = pick([
    [1, 1],
    [2, 1],
    [1, 2],
    [3, 1],
    [3, 2],
  ]);
  const n = m + d;
  const u = randInt(2, 4);
  const v = randInt(2, 5);
  const AD = m * u;
  const DB = d * u;
  const AB = n * u;
  const DE = m * v;
  const BC = n * v;

  const mcq = buildMcq(
    { key: `${BC}`, latex: `${BC} cm` },
    [
      {
        key: `${Math.round((DE * DB) / AD)}`,
        latex: `${Math.round((DE * DB) / AD)} cm`,
      },
      { key: `${BC + v}`, latex: `${BC + v} cm` },
      { key: `${Math.max(2, BC - v)}`, latex: `${Math.max(2, BC - v)} cm` },
      { key: `${BC + 2}`, latex: `${BC + 2} cm` },
    ],
    (g) => ({ key: `${BC + g * 3}`, latex: `${BC + g * 3} cm` }),
  );

  return {
    topic: "Kesebangunan",
    stem: `Perhatikan gambar \\(\\triangle ABC\\) dengan \\(DE \\parallel BC\\). Panjang sisi \\(BC\\) adalah...`,
    diagram: buildParallelTriangleSvg(
      `${AD} cm`,
      `${DB} cm`,
      `${DE} cm`,
      "BC = ?",
    ),
    expr: null,
    ...mcq,
    explanation: `\\(AB = ${AD} + ${DB} = ${AB}\\text{ cm}\\). Maka \\(\\frac{${AD}}{${AB}} = \\frac{${DE}}{BC} \\implies BC = \\frac{${AB} \\times ${DE}}{${AD}} = ${BC}\\text{ cm}\\).`,
  };
}

function qCepat7Refleksi() {
  let x = randNonZero(-6, 6);
  let y = randNonZero(-6, 6);
  while (Math.abs(x) === Math.abs(y)) y = randNonZero(-6, 6);

  const sub = pick(["sx", "sy", "yx", "ynx"]);
  const map = {
    sx: { xp: x, yp: -y, txt: "sumbu-\\(x\\)", rule: "(x, -y)" },
    sy: { xp: -x, yp: y, txt: "sumbu-\\(y\\)", rule: "(-x, y)" },
    yx: { xp: y, yp: x, txt: "garis \\(y = x\\)", rule: "(y, x)" },
    ynx: { xp: -y, yp: -x, txt: "garis \\(y = -x\\)", rule: "(-y, -x)" },
  }[sub];

  const mk = (px, py) => ({
    key: `${px},${py}`,
    latex: `\\((${px},\\; ${py})\\)`,
  });
  const mcq = buildMcq(
    mk(map.xp, map.yp),
    [mk(x, -y), mk(-x, y), mk(y, x), mk(-y, -x), mk(-x, -y)],
    (g) => mk(map.xp + g, map.yp),
  );

  return {
    topic: "Transformasi",
    stem: `Bayangan titik \\(A(${x},\\; ${y})\\) oleh refleksi terhadap ${map.txt} adalah...`,
    expr: null,
    ...mcq,
    explanation: `Refleksi terhadap ${map.txt} mengikuti aturan \\((x, y) \\mapsto ${map.rule}\\), jadi \\(A'(${map.xp}, ${map.yp})\\).`,
  };
}

function qCepat8Translasi() {
  const x = randInt(-6, 6);
  const y = randInt(-6, 6);
  const a = randNonZero(-6, 6);
  const b = randNonZero(-6, 6);
  const xp = x + a;
  const yp = y + b;
  const mk = (px, py) => ({
    key: `${px},${py}`,
    latex: `\\((${px},\\; ${py})\\)`,
  });

  const mcq = buildMcq(
    mk(xp, yp),
    [mk(x - a, y - b), mk(xp, y - b), mk(x - a, yp), mk(x + b, y + a)],
    (g) => mk(xp + g, yp - 1),
  );

  return {
    topic: "Transformasi",
    stem: `Bayangan titik \\(P(${x},\\; ${y})\\) setelah translasi \\(T = \\begin{pmatrix} ${a} \\\\ ${b} \\end{pmatrix}\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(P' = (${x} + ${wrapSigned(a)},\\; ${y} + ${wrapSigned(b)}) = (${xp},\\; ${yp})\\).`,
  };
}

function qCepat9Rotasi() {
  let x = randNonZero(-6, 6);
  let y = randNonZero(-6, 6);
  while (Math.abs(x) === Math.abs(y)) y = randNonZero(-6, 6);

  const sub = pick(["p90", "m90", "180"]);
  const cfg = {
    p90: {
      xp: -y,
      yp: x,
      desc: "\\(+90^\\circ\\) (berlawanan jarum jam)",
      rule: "(-y, x)",
    },
    m90: {
      xp: y,
      yp: -x,
      desc: "\\(-90^\\circ\\) (searah jarum jam)",
      rule: "(y, -x)",
    },
    180: { xp: -x, yp: -y, desc: "\\(180^\\circ\\)", rule: "(-x, -y)" },
  }[sub];

  const mk = (px, py) => ({
    key: `${px},${py}`,
    latex: `\\((${px},\\; ${py})\\)`,
  });
  const mcq = buildMcq(
    mk(cfg.xp, cfg.yp),
    [mk(-y, x), mk(y, -x), mk(-x, -y), mk(y, x), mk(-x, y)],
    (g) => mk(cfg.xp + g, cfg.yp),
  );

  return {
    topic: "Transformasi",
    stem: `Bayangan titik \\(B(${x},\\; ${y})\\) hasil rotasi pusat \\(O(0, 0)\\) sebesar ${cfg.desc} adalah...`,
    expr: null,
    ...mcq,
    explanation: `Rotasi ${cfg.desc} mengikuti \\((x, y) \\mapsto ${cfg.rule}\\), jadi \\(B'(${cfg.xp}, ${cfg.yp})\\).`,
  };
}

function qCepat10Dilatasi() {
  const k = pick([-3, -2, 2, 3, 4]);
  const x = randNonZero(-5, 5);
  let y = randNonZero(-5, 5);
  while (y === x) y = randNonZero(-5, 5);
  const xp = k * x;
  const yp = k * y;
  const mk = (px, py) => ({
    key: `${px},${py}`,
    latex: `\\((${px},\\; ${py})\\)`,
  });

  const mcq = buildMcq(
    mk(xp, yp),
    [mk(-xp, -yp), mk(x + k, y + k), mk(xp, y), mk(x, yp)],
    (g) => mk(xp + g, yp),
  );

  return {
    topic: "Transformasi",
    stem: `Bayangan titik \\(C(${x},\\; ${y})\\) oleh dilatasi \\([O,\\; ${k}]\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(C' = (${k} \\times ${wrapSigned(x)},\\; ${k} \\times ${wrapSigned(y)}) = (${xp},\\; ${yp})\\).`,
  };
}

// --- 10 Generator Soal Cerita (Bagian B) ---
function qCerita11Kolam() {
  const p = randInt(8, 16);
  const l = randInt(4, 10);
  const kel = 2 * (p + l);
  const harga = pick([25000, 30000, 40000, 50000]);
  const ans = kel * harga;

  const mcq = buildMcq(
    { key: `${ans}`, latex: fmtRp(ans) },
    [
      { key: `${(p + l) * harga}`, latex: fmtRp((p + l) * harga) },
      { key: `${p * l * harga}`, latex: fmtRp(p * l * harga) },
      { key: `${ans + 2 * harga}`, latex: fmtRp(ans + 2 * harga) },
      {
        key: `${Math.max(harga, ans - 2 * harga)}`,
        latex: fmtRp(Math.max(harga, ans - 2 * harga)),
      },
    ],
    (g) => ({ key: `${ans + g * harga}`, latex: fmtRp(ans + g * harga) }),
  );

  return {
    topic: "Objek Geometri",
    stem: `Sebuah taman persegi panjang berukuran \\(${p}\\text{ m} \\times ${l}\\text{ m}\\) akan dipagari di sekelilingnya. Jika biaya pagar ${fmtRp(harga)} per meter, total biaya pemagaran adalah...`,
    expr: null,
    ...mcq,
    explanation: `Keliling taman \\(= 2(${p} + ${l}) = ${kel}\\text{ m}\\). Total biaya \\(= ${kel} \\times ${fmtID(harga)} =\\) <strong>${fmtRp(ans)}</strong>.`,
  };
}

function qCerita12DrumTabung() {
  const r = pick([7, 14]);
  const t = randInt(6, 15);
  const ans = 22 * (r / 7) * r * t;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} liter` },
    [
      {
        key: `${Math.round(ans / 2)}`,
        latex: `${fmtID(Math.round(ans / 2))} liter`,
      },
      { key: `${ans + 154}`, latex: `${fmtID(ans + 154)} liter` },
      {
        key: `${Math.max(154, ans - 154)}`,
        latex: `${fmtID(Math.max(154, ans - 154))} liter`,
      },
      { key: `${2 * ans}`, latex: `${fmtID(2 * ans)} liter` },
    ],
    (g) => ({
      key: `${ans + g * 308}`,
      latex: `${fmtID(ans + g * 308)} liter`,
    }),
  );

  return {
    topic: "Objek Geometri",
    stem: `Sebuah drum air berbentuk tabung memiliki jari-jari \\(${r}\\text{ dm}\\) dan tinggi \\(${t}\\text{ dm}\\). Jika drum terisi penuh (\\(\\pi = \\frac{22}{7}\\), ingat \\(1\\text{ dm}^3 = 1\\text{ liter}\\)), volume air di dalamnya adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(V = \\frac{22}{7} \\times ${r}^2 \\times ${t} = ${fmtID(ans)}\\text{ dm}^3 = ${fmtID(ans)}\\text{ liter}\\).`,
  };
}

function qCerita13TanggaPyth() {
  const [a, b, c] = pick([
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [9, 12, 15],
    [8, 15, 17],
  ]);
  const mcq = buildMcq(
    { key: `${b}`, latex: `${b} m` },
    [
      { key: `${b + 1}`, latex: `${b + 1} m` },
      { key: `${Math.max(2, b - 1)}`, latex: `${Math.max(2, b - 1)} m` },
      { key: `${c - a}`, latex: `${c - a} m` },
      { key: `${b + 2}`, latex: `${b + 2} m` },
    ],
    (g) => ({ key: `${b + g + 2}`, latex: `${b + g + 2} m` }),
  );

  return {
    topic: "Pythagoras",
    stem: `Sebuah tangga sepanjang \\(${c}\\text{ m}\\) disandarkan pada dinding vertikal. Jika jarak ujung bawah tangga ke dinding \\(${a}\\text{ m}\\), tinggi ujung atas tangga dari lantai adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(t = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c} - ${a * a}} = \\sqrt{${b * b}} = ${b}\\text{ m}\\).`,
  };
}

function qCerita14KapalPyth() {
  const [a, b, c] = pick([
    [6, 8, 10],
    [9, 12, 15],
    [5, 12, 13],
    [12, 16, 20],
    [8, 15, 17],
    [7, 24, 25],
  ]);
  const arah1 = pick(["Timur", "Barat"]);
  const arah2 = pick(["Utara", "Selatan"]);

  const mcq = buildMcq(
    { key: `${c}`, latex: `${c} km` },
    [
      { key: `${a + b}`, latex: `${a + b} km` },
      { key: `${c + 2}`, latex: `${c + 2} km` },
      { key: `${Math.max(2, c - 2)}`, latex: `${Math.max(2, c - 2)} km` },
      { key: `${c + 1}`, latex: `${c + 1} km` },
    ],
    (g) => ({ key: `${c + g + 3}`, latex: `${c + g + 3} km` }),
  );

  return {
    topic: "Pythagoras",
    stem: `Sebuah kapal berlayar sejauh \\(${a}\\text{ km}\\) ke arah ${arah1}, lalu berbelok ke arah ${arah2} sejauh \\(${b}\\text{ km}\\). Jarak terpendek kapal dari titik keberangkatan adalah...`,
    expr: null,
    ...mcq,
    explanation: `Kedua arah saling tegak lurus: \\(d = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}} = ${c}\\text{ km}\\).`,
  };
}

function qCerita15LayanganPyth() {
  const [a, b, c] = pick([
    [9, 12, 15],
    [12, 16, 20],
    [15, 20, 25],
    [8, 15, 17],
    [7, 24, 25],
    [10, 24, 26],
  ]);
  const mcq = buildMcq(
    { key: `${b}`, latex: `${b} m` },
    [
      { key: `${b + 2}`, latex: `${b + 2} m` },
      { key: `${Math.max(3, b - 2)}`, latex: `${Math.max(3, b - 2)} m` },
      { key: `${c - a}`, latex: `${c - a} m` },
      { key: `${b + 4}`, latex: `${b + 4} m` },
    ],
    (g) => ({ key: `${b + g * 3}`, latex: `${b + g * 3} m` }),
  );

  return {
    topic: "Pythagoras",
    stem: `Rafi bermain layangan dengan tali tegang sepanjang \\(${c}\\text{ m}\\). Jarak mendatar dari posisi Rafi ke titik tepat di bawah layangan adalah \\(${a}\\text{ m}\\). Ketinggian layangan dihitung dari posisi tangan Rafi adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(t = \\sqrt{${c}^2 - ${a}^2} = \\sqrt{${c * c - a * a}} = ${b}\\text{ m}\\).`,
  };
}

function qCerita16Bayangan() {
  const t1 = pick([1.5, 2, 2.5, 3]);
  const b1 = pick([2, 3, 4]);
  const k = randInt(3, 7);
  const b2 = b1 * k;
  const ans = Number((t1 * k).toFixed(2));

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtNumLatex(ans)} m` },
    [
      { key: `${ans + t1}`, latex: `${fmtNumLatex(ans + t1)} m` },
      {
        key: `${Math.max(2, ans - t1)}`,
        latex: `${fmtNumLatex(Math.max(2, ans - t1))} m`,
      },
      { key: `${ans + 2}`, latex: `${fmtNumLatex(ans + 2)} m` },
      { key: `${b2 - b1}`, latex: `${b2 - b1} m` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `${fmtNumLatex(ans + g * 3)} m` }),
  );

  return {
    topic: "Kesebangunan",
    stem: `Tongkat setinggi \\(${fmtNumLatex(t1)}\\text{ m}\\) memiliki bayangan sepanjang \\(${b1}\\text{ m}\\). Di saat yang sama, bayangan sebuah tiang bendera panjangnya \\(${b2}\\text{ m}\\). Tinggi tiang bendera tersebut adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(\\frac{${fmtNumLatex(t1)}}{t} = \\frac{${b1}}{${b2}} \\implies t = \\frac{${fmtNumLatex(t1)} \\times ${b2}}{${b1}} = ${fmtNumLatex(ans)}\\text{ m}\\).`,
  };
}

function qCerita17FotoBingkai() {
  const [l1, p1] = pick([
    [3, 4],
    [4, 6],
    [6, 9],
    [4, 5],
    [6, 8],
    [5, 7],
  ]);
  const k = randInt(2, 5);
  const l2 = l1 * k;
  const p2 = p1 * k;

  const mcq = buildMcq(
    { key: `${p2}`, latex: `${p2} cm` },
    [
      { key: `${p2 + l1}`, latex: `${p2 + l1} cm` },
      { key: `${Math.max(4, p2 - l1)}`, latex: `${Math.max(4, p2 - l1)} cm` },
      { key: `${p1 + (l2 - l1)}`, latex: `${p1 + (l2 - l1)} cm` },
      { key: `${p2 + 2}`, latex: `${p2 + 2} cm` },
    ],
    (g) => ({ key: `${p2 + g * 3}`, latex: `${p2 + g * 3} cm` }),
  );

  return {
    topic: "Kesebangunan",
    stem: `Sebuah foto berukuran lebar \\(${l1}\\text{ cm}\\) dan panjang \\(${p1}\\text{ cm}\\) diperbesar secara sebangun hingga lebarnya menjadi \\(${l2}\\text{ cm}\\). Panjang foto setelah diperbesar adalah...`,
    expr: null,
    ...mcq,
    explanation: `Faktor perbesaran \\(= \\frac{${l2}}{${l1}} = ${k}\\). Panjang baru \\(= ${p1} \\times ${k} = ${p2}\\text{ cm}\\).`,
  };
}

function qCerita18Sungai() {
  const [m, d] = pick([
    [1, 2],
    [2, 1],
    [1, 3],
    [2, 3],
    [3, 2],
  ]);
  const u = randInt(2, 4);
  const v = randInt(3, 6);
  const AD = m * u;
  const DB = d * u;
  const AB = (m + d) * u;
  const DE = m * v;
  const BC = (m + d) * v;

  const mcq = buildMcq(
    { key: `${BC}`, latex: `${BC} m` },
    [
      {
        key: `${Math.round((DE * DB) / AD)}`,
        latex: `${Math.round((DE * DB) / AD)} m`,
      },
      { key: `${BC + v}`, latex: `${BC + v} m` },
      { key: `${Math.max(3, BC - v)}`, latex: `${Math.max(3, BC - v)} m` },
      { key: `${BC + 2}`, latex: `${BC + 2} m` },
    ],
    (g) => ({ key: `${BC + g * 4}`, latex: `${BC + g * 4} m` }),
  );

  return {
    topic: "Kesebangunan",
    stem: `Untuk memperkirakan lebar sungai (\\(BC\\)), pengukur memasang patok membentuk \\(\\triangle ABC\\) dengan \\(DE \\parallel BC\\). Jika \\(AD = ${AD}\\text{ m}\\), \\(DB = ${DB}\\text{ m}\\), dan \\(DE = ${DE}\\text{ m}\\), maka lebar sungai \\(BC\\) adalah...`,
    diagram: buildParallelTriangleSvg(
      `${AD} m`,
      `${DB} m`,
      `${DE} m`,
      "BC = ?",
    ),
    expr: null,
    ...mcq,
    explanation: `\\(AB = ${AD} + ${DB} = ${AB}\\text{ m}\\). \\(\\frac{${AD}}{${AB}} = \\frac{${DE}}{BC} \\implies BC = \\frac{${AB} \\times ${DE}}{${AD}} = ${BC}\\text{ m}\\).`,
  };
}

function qCerita19TranslasiPeta() {
  const x = randInt(-4, 5);
  const y = randInt(-4, 5);
  const dxMag = randInt(2, 6);
  const dyMag = randInt(2, 6);
  const kanan = Math.random() < 0.5;
  const atas = Math.random() < 0.5;
  const dx = kanan ? dxMag : -dxMag;
  const dy = atas ? dyMag : -dyMag;
  const xp = x + dx;
  const yp = y + dy;
  const mk = (px, py) => ({
    key: `${px},${py}`,
    latex: `\\((${px},\\; ${py})\\)`,
  });

  const mcq = buildMcq(
    mk(xp, yp),
    [mk(x - dx, y - dy), mk(xp, y - dy), mk(x - dx, yp), mk(x + dy, y + dx)],
    (g) => mk(xp + g, yp),
  );

  return {
    topic: "Transformasi",
    stem: `Sebuah drone berada di koordinat \\((${x},\\; ${y})\\). Drone lalu bergerak \\(${dxMag}\\) satuan ke <strong>${kanan ? "kanan" : "kiri"}</strong> dan \\(${dyMag}\\) satuan ke <strong>${atas ? "atas" : "bawah"}</strong>. Koordinat posisi akhir drone adalah...`,
    expr: null,
    ...mcq,
    explanation: `Translasi \\(T = \\begin{pmatrix} ${dx} \\\\ ${dy} \\end{pmatrix}\\): \\((${x} + ${wrapSigned(dx)},\\; ${y} + ${wrapSigned(dy)}) = (${xp},\\; ${yp})\\).`,
  };
}

function qCerita20DilatasiLuas() {
  const p = randInt(3, 7);
  const l = randInt(2, 5);
  const k = pick([2, 3, 4]);
  const lAwal = p * l;
  const ans = lAwal * k * k;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} satuan luas` },
    [
      { key: `${lAwal * k}`, latex: `${fmtID(lAwal * k)} satuan luas` },
      { key: `${ans + lAwal}`, latex: `${fmtID(ans + lAwal)} satuan luas` },
      {
        key: `${Math.max(lAwal, ans - lAwal)}`,
        latex: `${fmtID(Math.max(lAwal, ans - lAwal))} satuan luas`,
      },
      {
        key: `${lAwal * (k + 1)}`,
        latex: `${fmtID(lAwal * (k + 1))} satuan luas`,
      },
    ],
    (g) => ({
      key: `${ans + g * 10}`,
      latex: `${fmtID(ans + g * 10)} satuan luas`,
    }),
  );

  return {
    topic: "Transformasi",
    stem: `Sebuah persegi panjang pada bidang Cartesius memiliki luas \\(${lAwal}\\) satuan luas (ukuran \\(${p} \\times ${l}\\)). Jika bangun tersebut didilatasi dengan pusat \\(O(0, 0)\\) dan faktor skala \\(k = ${k}\\), maka <strong>luas bayangannya</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `Panjang dan lebar masing-masing dikali \\(${k}\\), sehingga luas dikali \\(k^2\\): \\(L' = ${k}^2 \\times ${lAwal} = ${k * k} \\times ${lAwal} = ${fmtID(ans)}\\) satuan luas.`,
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
      ? "Konsep Geometri Sudah Kamu Kuasai!"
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

  // Kirim skor ke Google Apps Script (Kolom K: Skor Geometri)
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
      materi: "geometri",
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
