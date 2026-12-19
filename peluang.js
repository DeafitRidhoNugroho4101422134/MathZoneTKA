// =======================================================
// KONFIGURASI GOOGLE APPS SCRIPT (SAMAKAN DENGAN menu.js)
// =======================================================
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby97jJCSdu9C_I8UyF0KZswQGox16U-9s-e3yq2IpPKdvX6wwDlemlUDLQkHkcZoylV/exec";

const SESSION_KEY = "mathzone_session";
const LEGACY_NAME_KEY = "mathzone_asas1_siswa";
const BEST_SCORE_KEY = "mathzone_peluang_best";
const REQUEST_TIMEOUT_MS = 9000;

const CALC_PANELS = ["data", "pemusatan", "penyebaran", "peluang"];
const calcState = {
  data: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  pemusatan: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  penyebaran: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  peluang: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
};

let diceCounts = [0, 0, 0, 0, 0, 0];
let diceTotal = 0;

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
  pasangEventMiniStat();
  pasangEventMiniDice();
  pasangEventKuis();

  // Muat soal awal di semua 4 kalkulator latihan + kedua alat bantu
  CALC_PANELS.forEach((panel) => muatSoalKalkulator(panel));
  jalankanAlatStat();
  lemparDaduSimulasi(30);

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
// UTILITAS MATEMATIKA, STATISTIKA & DIAGRAM SVG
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

function simplifyFrac(num, den) {
  if (num === 0) return { n: 0, d: 1 };
  const sign = num < 0 !== den < 0 ? -1 : 1;
  const g = gcd(num, den);
  return { n: sign * (Math.abs(num) / g), d: Math.abs(den) / g };
}

function fracLatex(num, den) {
  const f = simplifyFrac(num, den);
  if (f.n === 0) return "0";
  if (f.d === 1) return `${f.n}`;
  return `\\frac{${f.n}}{${f.d}}`;
}

function fmtID(n) {
  const clean = Math.abs(n) < 1e-10 ? 0 : Number(Number(n).toFixed(4));
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 }).format(
    clean,
  );
}

function fmtNumLatex(n) {
  const clean = Math.abs(n) < 1e-10 ? 0 : Number(Number(n).toFixed(4));
  if (Number.isInteger(clean)) return fmtID(clean);
  return String(clean).replace(".", "{,}");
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

function calcMedian(sortedArr) {
  const len = sortedArr.length;
  if (len === 0) return 0;
  const mid = Math.floor(len / 2);
  if (len % 2 === 1) return sortedArr[mid];
  return (sortedArr[mid - 1] + sortedArr[mid]) / 2;
}

function calcModes(arr) {
  const freq = new Map();
  let maxFreq = 0;
  for (const v of arr) {
    const c = (freq.get(v) || 0) + 1;
    freq.set(v, c);
    if (c > maxFreq) maxFreq = c;
  }
  if (maxFreq <= 1) return { modes: [], maxFreq };
  const modes = [];
  for (const [k, c] of freq.entries()) {
    if (c === maxFreq) modes.push(k);
  }
  modes.sort((a, b) => a - b);
  return { modes, maxFreq };
}

function calcStats(rawArr) {
  const sorted = rawArr.slice().sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const mid = Math.floor(n / 2);
  const lower = n % 2 === 1 ? sorted.slice(0, mid) : sorted.slice(0, mid);
  const upper = n % 2 === 1 ? sorted.slice(mid + 1) : sorted.slice(mid);
  const q1 = lower.length ? calcMedian(lower) : sorted[0];
  const q2 = calcMedian(sorted);
  const q3 = upper.length ? calcMedian(upper) : sorted[n - 1];
  const range = sorted[n - 1] - sorted[0];
  const hamparan = q3 - q1;
  const qd = hamparan / 2;
  const modeInfo = calcModes(sorted);

  return {
    sorted,
    lower,
    upper,
    n,
    sum,
    mean,
    q1,
    q2,
    q3,
    range,
    hamparan,
    qd,
    modeInfo,
  };
}

function makeUniqueModeDataset(len, minVal, maxVal) {
  const modeVal = randInt(minVal, maxVal);
  const modeCount = len >= 9 ? 4 : 3;
  const arr = Array(modeCount).fill(modeVal);
  const counts = new Map([[modeVal, modeCount]]);

  while (arr.length < len) {
    const cand = randInt(minVal, maxVal);
    if (cand === modeVal) continue;
    const c = counts.get(cand) || 0;
    if (c < modeCount - 1) {
      arr.push(cand);
      counts.set(cand, c + 1);
    }
  }
  return { arr: shuffle(arr), modeVal, modeCount };
}

function makeCleanMeanDataset(len, baseMin, baseMax) {
  const targetMean = randInt(baseMin, baseMax);
  const arr = Array(len).fill(targetMean);
  const steps = Math.max(4, len);
  for (let i = 0; i < steps; i++) {
    const idxA = randInt(0, len - 1);
    let idxB = randInt(0, len - 1);
    if (idxA === idxB) idxB = (idxA + 1) % len;
    const delta = randInt(1, 3);
    arr[idxA] += delta;
    arr[idxB] -= delta;
  }
  const minBound = Math.max(1, targetMean - 6);
  const maxBound = baseMax > 20 ? 100 : 12;
  if (arr.some((v) => v < minBound || v > maxBound)) {
    return makeCleanMeanDataset(len, baseMin, baseMax);
  }
  return { arr: shuffle(arr), mean: targetMean };
}

function buildFreqTableHtml(headerA, headerB, rows) {
  const col1 = rows.map((r) => `<td>${r.label}</td>`).join("");
  const col2 = rows.map((r) => `<td>${r.freq}</td>`).join("");
  return `
    <div class="freq-table-wrap">
      <table class="freq-table">
        <tr><th>${headerA}</th>${col1}</tr>
        <tr><th>${headerB}</th>${col2}</tr>
      </table>
    </div>
  `;
}

function buildPieSvg(angleDeg, labelMain, labelSub) {
  const cx = 130;
  const cy = 88;
  const r = 64;
  const safeAngle = Math.max(10, Math.min(350, angleDeg));
  const rad = ((safeAngle - 90) * Math.PI) / 180;
  const xEnd = cx + r * Math.cos(rad);
  const yEnd = cy + r * Math.sin(rad);
  const largeArc = safeAngle > 180 ? 1 : 0;
  const midRad = ((safeAngle / 2 - 90) * Math.PI) / 180;
  const lx = cx + r * 0.56 * Math.cos(midRad);
  const ly = cy + r * 0.56 * Math.sin(midRad);

  return `
    <div class="data-svg-wrap">
      <svg class="data-svg" viewBox="0 0 260 176" role="img" aria-label="Ilustrasi diagram lingkaran">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff3c4" stroke="#7b533b" stroke-width="2.5" />
        <path d="M${cx},${cy} L${cx},${cy - r} A${r},${r} 0 ${largeArc},1 ${xEnd.toFixed(1)},${yEnd.toFixed(1)} Z" fill="#fe5900" stroke="#7b533b" stroke-width="2.5" stroke-linejoin="round" />
        <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#fffdf0" stroke="#432818" stroke-width="2.6" paint-order="stroke" font-family="Fredoka, sans-serif">${labelMain}</text>
        <text x="${cx}" y="168" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7b533b" font-family="Fredoka, sans-serif">${labelSub}</text>
      </svg>
    </div>
  `;
}

function buildBarSvg(labels, values, caption) {
  const maxVal = Math.max(...values, 1);
  const yMax = Math.ceil(maxVal / 10) * 10 || maxVal + 2;
  const chartLeft = 36;
  const chartRight = 268;
  const chartTop = 24;
  const chartBottom = 132;
  const plotW = chartRight - chartLeft;
  const plotH = chartBottom - chartTop;
  const step = plotW / labels.length;
  const barW = Math.min(36, step * 0.56);

  const lines = [];
  for (let i = 0; i <= 2; i++) {
    const val = Math.round((yMax * i) / 2);
    const y = chartBottom - (plotH * i) / 2;
    lines.push(
      `<line x1="${chartLeft}" y1="${y}" x2="${chartRight}" y2="${y}" stroke="#f0e4b6" stroke-width="1.2" />`,
    );
    lines.push(
      `<text x="${chartLeft - 6}" y="${y + 4}" text-anchor="end" font-size="10" font-weight="600" fill="#7b533b" font-family="Fredoka, sans-serif">${val}</text>`,
    );
  }

  const bars = labels
    .map((lbl, idx) => {
      const v = values[idx];
      const h = (v / yMax) * plotH;
      const x = chartLeft + step * idx + (step - barW) / 2;
      const y = chartBottom - h;
      const centerX = x + barW / 2;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="#fe5900" stroke="#432818" stroke-width="1.6" />
        <text x="${centerX.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#432818" font-family="Fredoka, sans-serif">${v}</text>
        <text x="${centerX.toFixed(1)}" y="${chartBottom + 15}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#7b533b" font-family="Fredoka, sans-serif">${lbl}</text>
      `;
    })
    .join("");

  return `
    <div class="data-svg-wrap">
      <svg class="data-svg" viewBox="0 0 284 168" role="img" aria-label="Ilustrasi diagram batang">
        ${lines.join("")}
        <line x1="${chartLeft}" y1="${chartBottom}" x2="${chartRight}" y2="${chartBottom}" stroke="#432818" stroke-width="2" />
        <line x1="${chartLeft}" y1="${chartTop}" x2="${chartLeft}" y2="${chartBottom}" stroke="#432818" stroke-width="2" />
        ${bars}
        <text x="150" y="162" text-anchor="middle" font-size="10.5" font-weight="700" fill="#7b533b" font-family="Fredoka, sans-serif">${caption}</text>
      </svg>
    </div>
  `;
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
    return `<div class="calc-choice-row">${buttons}</div>${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}`;
  }

  if (spec.type === "fraction") {
    return `
      <div class="calc-input-row">
        ${spec.prefix ? `<span class="calc-inline-label">${spec.prefix}</span>` : ""}
        <div class="calc-frac-box">
          <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-num" placeholder="a" autocomplete="off" aria-label="Pembilang" />
          <div class="calc-frac-bar"></div>
          <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-den" placeholder="b" autocomplete="off" aria-label="Penyebut" />
        </div>
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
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

  return "";
}

function checkFractionAnswer(panel, targetNum, targetDen, explain) {
  const uNum = parseIndoNumber(
    document.getElementById(`in-${panel}-num`).value,
  );
  const uDen = parseIndoNumber(
    document.getElementById(`in-${panel}-den`).value,
  );

  if (uNum === null || uDen === null) {
    return {
      status: "empty",
      message:
        "Isi kotak pembilang (atas) dan penyebut (bawah) terlebih dahulu.",
    };
  }
  if (!Number.isInteger(uNum) || !Number.isInteger(uDen) || uDen === 0) {
    return {
      status: "empty",
      message:
        "Pembilang dan penyebut harus bilangan bulat, serta penyebut tidak boleh 0.",
    };
  }
  if (uNum < 0 || uDen < 0) {
    return {
      status: "err",
      message: `<strong>Belum tepat.</strong> Nilai peluang selalu non-negatif (\\(0 \\le P \\le 1\\)). ${explain}`,
    };
  }

  const simp = simplifyFrac(targetNum, targetDen);
  if (uNum * simp.d === simp.n * uDen) {
    const isSimplified = gcd(uNum, uDen) === 1;
    const tip = isSimplified
      ? ""
      : ` Bentuk paling sederhananya adalah \\(${fracLatex(simp.n, simp.d)}\\).`;
    return {
      status: "ok",
      message: `<strong>Benar!</strong>${tip} ${explain}`,
    };
  }

  return { status: "err", message: `<strong>Belum tepat.</strong> ${explain}` };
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
  if (panel === "data") {
    const m = mode === "semua" ? pick(["tabel", "derajat", "persen"]) : mode;
    if (m === "tabel") return genCalcDataTabel();
    if (m === "derajat") return genCalcDataDerajat();
    return genCalcDataPersen();
  }

  if (panel === "pemusatan") {
    const m =
      mode === "semua" ? pick(["mean", "median", "modus", "gabungan"]) : mode;
    if (m === "mean") return genCalcMean();
    if (m === "median") return genCalcMedian();
    if (m === "modus") return genCalcModus();
    return genCalcGabungan();
  }

  if (panel === "penyebaran") {
    const m =
      mode === "semua" ? pick(["jangkauan", "kuartil", "hamparan"]) : mode;
    if (m === "jangkauan") return genCalcJangkauan();
    if (m === "kuartil") return genCalcKuartil();
    return genCalcHamparan();
  }

  // panel === "peluang"
  const m =
    mode === "semua"
      ? pick(["teoretis", "komplemen", "relatif", "harapan"])
      : mode;
  if (m === "teoretis") return genCalcPeluangTeoretis();
  if (m === "komplemen") return genCalcKomplemen();
  if (m === "relatif") return genCalcFrekRelatif();
  return genCalcFrekHarapan();
}

// --- Sesi 1: Membaca & Menyajikan Data ---
function genCalcDataTabel() {
  if (Math.random() < 0.55) {
    const vals = [60, 70, 80, 90, 100];
    const freqs = vals.map(() => randInt(2, 8));
    const cutIdx = pick([1, 2, 3]);
    const cutVal = vals[cutIdx];
    const total = freqs.reduce((a, b) => a + b, 0);
    const ans = freqs.slice(cutIdx).reduce((a, b) => a + b, 0);
    const tableHtml = buildFreqTableHtml(
      "Nilai",
      "Frekuensi",
      vals.map((v, i) => ({ label: v, freq: freqs[i] })),
    );

    return {
      promptHtml: `Perhatikan tabel nilai ulangan berikut. Berapa banyak siswa yang memperoleh nilai <strong>\\(\\ge ${cutVal}\\)</strong>?${tableHtml}`,
      input: {
        type: "number",
        prefix: "Banyak \\(=\\)",
        placeholder: "siswa",
        suffix: "siswa",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan banyak siswa terlebih dahulu.",
          };
        const addParts = freqs.slice(cutIdx).join(" + ");
        const explain = `Jumlahkan frekuensi nilai \\(\\ge ${cutVal}\\) (total seluruhnya \\(${total}\\) siswa): $$${addParts} = ${ans}\\text{ siswa}$$`;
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

  const labels = ["Sen", "Sel", "Rab", "Kam"];
  const values = labels.map(() => 5 * randInt(2, 10));
  const maxV = Math.max(...values);
  const minV = Math.min(...values);
  const askDiff = maxV !== minV;
  const ans = askDiff ? maxV - minV : values.reduce((a, b) => a + b, 0);
  const svg = buildBarSvg(labels, values, "Pengunjung Perpustakaan");

  return {
    promptHtml: askDiff
      ? `Perhatikan diagram batang berikut. Berapa <strong>selisih</strong> pengunjung terbanyak dan tersedikit?${svg}`
      : `Perhatikan diagram batang berikut. Berapa <strong>total</strong> seluruh pengunjung selama 4 hari?${svg}`,
    input: {
      type: "number",
      prefix: askDiff ? "Selisih \\(=\\)" : "Total \\(=\\)",
      placeholder: "orang",
      suffix: "orang",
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
      const explain = askDiff
        ? `$$${maxV} - ${minV} = ${ans}\\text{ orang}$$`
        : `$$${values.join(" + ")} = ${ans}\\text{ orang}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcDataDerajat() {
  const angles = [36, 45, 54, 60, 72, 90, 108, 120, 135, 144, 150];
  const angle = pick(angles);
  const d = 360 / gcd(angle, 360);
  const minM = Math.max(2, Math.ceil(40 / d));
  const maxM = Math.max(minM + 2, Math.floor(180 / d));
  const N = d * randInt(minM, maxM);
  const bagian = (angle * N) / 360;
  const findCount = Math.random() < 0.6;
  const label = pick(["Basket", "Futsal", "Musik", "Pramuka", "Tari"]);

  if (findCount) {
    return {
      promptHtml: `Dari survei terhadap <strong>\\(${N}\\) siswa</strong>, peminat <strong>${label}</strong> digambarkan dalam juring berikut. Berapa banyak siswa yang memilih ${label}?${buildPieSvg(angle, `${angle}°`, `Total: ${N} siswa`)}`,
      input: {
        type: "number",
        prefix: "Banyak \\(=\\)",
        placeholder: "siswa",
        suffix: "siswa",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan banyak siswa terlebih dahulu.",
          };
        const explain = `$$\\frac{${angle}^\\circ}{360^\\circ} \\times ${N} = ${bagian}\\text{ siswa}$$`;
        if (val === bagian)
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

  return {
    promptHtml: `Dari <strong>\\(${N}\\) siswa</strong>, sebanyak <strong>\\(${bagian}\\) siswa</strong> memilih ${label}. Berapa besar sudut juring ${label} pada diagram lingkaran?${buildPieSvg(angle, `?°`, `${bagian} dari ${N} siswa`)}`,
    input: {
      type: "number",
      prefix: "Sudut \\(=\\)",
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
      const explain = `$$\\frac{${bagian}}{${N}} \\times 360^\\circ = ${angle}^\\circ$$`;
      if (val === angle)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcDataPersen() {
  const percents = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60];
  const pct = pick(percents);
  const d = 100 / gcd(pct, 100);
  const minM = Math.max(2, Math.ceil(40 / d));
  const maxM = Math.max(minM + 2, Math.floor(200 / d));
  const N = d * randInt(minM, maxM);
  const bagian = (pct * N) / 100;
  const findCount = Math.random() < 0.6;
  const label = pick(["Renang", "Badminton", "PMR", "Robotik", "Voli"]);

  if (findCount) {
    const angleEq = (pct * 360) / 100;
    return {
      promptHtml: `Dari <strong>\\(${N}\\) siswa</strong>, sebanyak <strong>\\(${pct}\\%\\)</strong> memilih ${label}. Berapa banyak siswa yang memilih ${label}?${buildPieSvg(angleEq, `${pct}%`, `Total: ${N} siswa`)}`,
      input: {
        type: "number",
        prefix: "Banyak \\(=\\)",
        placeholder: "siswa",
        suffix: "siswa",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan banyak siswa terlebih dahulu.",
          };
        const explain = `$$\\frac{${pct}}{100} \\times ${N} = ${bagian}\\text{ siswa}$$`;
        if (val === bagian)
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

  const angleEq = (pct * 360) / 100;
  return {
    promptHtml: `Dari <strong>\\(${N}\\) siswa</strong>, sebanyak <strong>\\(${bagian}\\) siswa</strong> memilih ${label}. Berapa persentase siswa peminat ${label}?${buildPieSvg(angleEq, `?%`, `${bagian} dari ${N} siswa`)}`,
    input: {
      type: "number",
      prefix: "Persen \\(=\\)",
      placeholder: "angka",
      suffix: "\\(\\%\\)",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan angka persentase terlebih dahulu.",
        };
      const explain = `$$\\frac{${bagian}}{${N}} \\times 100\\% = ${pct}\\%$$`;
      if (val === pct)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 2: Ukuran Pemusatan (Mean, Median, Modus) ---
function genCalcMean() {
  const len = pick([5, 6, 7]);
  const { arr, mean } = makeCleanMeanDataset(len, 6, 9);
  const sum = arr.reduce((a, b) => a + b, 0);

  return {
    promptHtml: `Tentukan <strong>mean (rata-rata)</strong> dari data berikut:<div class="calc-expr">$$${arr.join(",\\; ")}$$</div>`,
    input: {
      type: "number",
      prefix: "\\(\\bar{x} =\\)",
      placeholder: "rata-rata",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai rata-rata terlebih dahulu.",
        };
      const explain = `$$\\bar{x} = \\frac{${arr.join(" + ")}}{${len}} = \\frac{${sum}}{${len}} = ${mean}$$`;
      if (Math.abs(val - mean) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcMedian() {
  const len = pick([6, 7, 8, 9]);
  const arr = Array.from({ length: len }, () => randInt(4, 15));
  const st = calcStats(arr);
  const ans = st.q2;
  const mid = Math.floor(len / 2);
  const stepText =
    len % 2 === 1
      ? `Data ganjil (\\(n = ${len}\\)), median adalah data ke-\\(${mid + 1}\\): \\(Me = ${fmtNumLatex(ans)}\\).`
      : `Data genap (\\(n = ${len}\\)): $$Me = \\frac{${st.sorted[mid - 1]} + ${st.sorted[mid]}}{2} = ${fmtNumLatex(ans)}$$`;

  return {
    promptHtml: `Tentukan <strong>median (\\(Me\\))</strong> dari data berikut:<div class="calc-expr">$$${arr.join(",\\; ")}$$</div>`,
    input: {
      type: "number",
      prefix: "\\(Me =\\)",
      placeholder: "median",
      hint: "Urutkan data dari terkecil ke terbesar dulu! Boleh pakai koma (mis. 7,5).",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai median terlebih dahulu.",
        };
      const explain = `Urutkan data: \\(${st.sorted.join(",\\; ")}\\). ${stepText}`;
      if (Math.abs(val - ans) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcModus() {
  const len = pick([8, 9, 10]);
  const { arr, modeVal, modeCount } = makeUniqueModeDataset(len, 4, 10);

  return {
    promptHtml: `Tentukan <strong>modus (\\(Mo\\))</strong> dari data berikut:<div class="calc-expr">$$${arr.join(",\\; ")}$$</div>`,
    input: { type: "number", prefix: "\\(Mo =\\)", placeholder: "modus" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai modus terlebih dahulu.",
        };
      const explain = `Nilai <strong>\\(${modeVal}\\)</strong> paling sering muncul, yaitu sebanyak <strong>\\(${modeCount}\\) kali</strong>.`;
      if (val === modeVal)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcGabungan() {
  if (Math.random() < 0.5) {
    // Rata-rata tabel frekuensi (hasil selalu bersih: bulat atau .5)
    const vals = [6, 7, 8, 9];
    let freqs = [2, 3, 3, 2];
    let sumXF = 0;
    let sumF = 10;
    for (let t = 0; t < 40; t++) {
      const cand = vals.map(() => randInt(1, 6));
      const sF = cand.reduce((a, b) => a + b, 0);
      const sXF = cand.reduce((acc, f, i) => acc + f * vals[i], 0);
      if ((sXF * 2) % sF === 0) {
        freqs = cand;
        sumF = sF;
        sumXF = sXF;
        break;
      }
    }
    if (sumXF === 0) {
      sumXF = freqs.reduce((acc, f, i) => acc + f * vals[i], 0);
    }
    const ans = sumXF / sumF;
    const tableHtml = buildFreqTableHtml(
      "Nilai (\\(x_i\\))",
      "Frekuensi (\\(f_i\\))",
      vals.map((v, i) => ({ label: v, freq: freqs[i] })),
    );

    return {
      promptHtml: `Hitung <strong>mean (rata-rata)</strong> dari tabel frekuensi berikut:${tableHtml}`,
      input: {
        type: "number",
        prefix: "\\(\\bar{x} =\\)",
        placeholder: "rata-rata",
        hint: "Gunakan rumus Σ(x · f) dibagi Σf.",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan nilai rata-rata terlebih dahulu.",
          };
        const mulStr = vals.map((v, i) => `${v}(${freqs[i]})`).join(" + ");
        const explain = `$$\\bar{x} = \\frac{${mulStr}}{${sumF}} = \\frac{${sumXF}}{${sumF}} = ${fmtNumLatex(ans)}$$`;
        if (Math.abs(val - ans) < 1e-6)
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

  // Rata-rata gabungan dua kelompok (selalu bulat)
  const [n1, n2] = pick([
    [10, 15],
    [12, 18],
    [15, 25],
    [20, 30],
    [8, 12],
    [10, 20],
  ]);
  const total = n1 + n2;
  const step = total / gcd(n2, total);
  let x1 = randInt(68, 82);
  let mult = randNonZero(-3, 3);
  while (x1 + step * mult < 58 || x1 + step * mult > 95) {
    mult = pick([-2, -1, 1, 2]);
  }
  const x2 = x1 + step * mult;
  const ans = (n1 * x1 + n2 * x2) / total;

  return {
    promptHtml: `Nilai rata-rata \\(${n1}\\) siswa kelompok A adalah \\(${x1}\\), sedangkan rata-rata \\(${n2}\\) siswa kelompok B adalah \\(${x2}\\). Berapa <strong>rata-rata gabungannya</strong>?`,
    input: {
      type: "number",
      prefix: "\\(\\bar{x}_{\\text{gab}} =\\)",
      placeholder: "rata-rata",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan rata-rata gabungan terlebih dahulu.",
        };
      const explain = `$$\\bar{x}_{\\text{gab}} = \\frac{${n1}(${x1}) + ${n2}(${x2})}{${n1} + ${n2}} = \\frac{${n1 * x1} + ${n2 * x2}}{${total}} = \\frac{${n1 * x1 + n2 * x2}}{${total}} = ${fmtNumLatex(ans)}$$`;
      if (Math.abs(val - ans) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 3: Ukuran Penyebaran (Jangkauan & Kuartil) ---
function genCalcJangkauan() {
  const len = pick([7, 8, 9]);
  const arr = Array.from({ length: len }, () => randInt(10, 40));
  const st = calcStats(arr);
  const minV = st.sorted[0];
  const maxV = st.sorted[len - 1];
  const ans = maxV - minV;

  return {
    promptHtml: `Tentukan <strong>jangkauan (range / \\(R\\))</strong> dari data berikut:<div class="calc-expr">$$${arr.join(",\\; ")}$$</div>`,
    input: { type: "number", prefix: "\\(R =\\)", placeholder: "jangkauan" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai jangkauan terlebih dahulu.",
        };
      const explain = `Urutkan: \\(${st.sorted.join(",\\; ")}\\). $$R = x_{\\text{maks}} - x_{\\text{min}} = ${maxV} - ${minV} = ${ans}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcKuartil() {
  const len = pick([7, 8, 9, 10]);
  const arr = Array.from({ length: len }, () => randInt(3, 18));
  const st = calcStats(arr);
  const askQ1 = Math.random() < 0.5;
  const ans = askQ1 ? st.q1 : st.q3;
  const lbl = askQ1 ? "Q_1" : "Q_3";
  const nama = askQ1 ? "kuartil bawah (\\(Q_1\\))" : "kuartil atas (\\(Q_3\\))";
  const halfArr = askQ1 ? st.lower : st.upper;

  return {
    promptHtml: `Tentukan <strong>${nama}</strong> dari data berikut:<div class="calc-expr">$$${arr.join(",\\; ")}$$</div>`,
    input: {
      type: "number",
      prefix: `\\(${lbl} =\\)`,
      placeholder: "kuartil",
      hint: "Urutkan data, belah dua di Q₂, lalu cari median belahan yang diminta.",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai kuartil terlebih dahulu.",
        };
      const explain = `Data terurut: \\(${st.sorted.join(",\\; ")}\\) (\\(Q_2 = ${fmtNumLatex(st.q2)}\\)). Belahan ${askQ1 ? "kiri" : "kanan"}: \\(${halfArr.join(",\\; ")}\\), sehingga \\(${lbl} = ${fmtNumLatex(ans)}\\).`;
      if (Math.abs(val - ans) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcHamparan() {
  const len = pick([7, 8, 9]);
  const arr = Array.from({ length: len }, () => randInt(4, 20));
  const st = calcStats(arr);
  const askH = Math.random() < 0.55;
  const ans = askH ? st.hamparan : st.qd;
  const lbl = askH ? "H" : "Q_d";
  const nama = askH
    ? "jangkauan interkuartil / hamparan (\\(H\\))"
    : "simpangan kuartil (\\(Q_d\\))";

  return {
    promptHtml: `Tentukan <strong>${nama}</strong> dari data berikut:<div class="calc-expr">$$${arr.join(",\\; ")}$$</div>`,
    input: {
      type: "number",
      prefix: `\\(${lbl} =\\)`,
      placeholder: askH ? "H" : "Qd",
      hint: askH
        ? "H = Q₃ − Q₁"
        : "Qd = ½(Q₃ − Q₁) — boleh memakai desimal dengan koma.",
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
      const rumus = askH
        ? `H = ${fmtNumLatex(st.q3)} - ${fmtNumLatex(st.q1)} = ${fmtNumLatex(st.hamparan)}`
        : `Q_d = \\frac{1}{2}(${fmtNumLatex(st.q3)} - ${fmtNumLatex(st.q1)}) = \\frac{${fmtNumLatex(st.hamparan)}}{2} = ${fmtNumLatex(st.qd)}`;
      const explain = `Data terurut: \\(${st.sorted.join(",\\; ")}\\). \\(Q_1 = ${fmtNumLatex(st.q1)},\\; Q_3 = ${fmtNumLatex(st.q3)}\\). $$${rumus}$$`;
      if (Math.abs(val - ans) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 4: Peluang Tunggal & Frekuensi Relatif ---
function genCalcPeluangTeoretis() {
  const tipe = randInt(1, 3);
  if (tipe === 1) {
    const cases = [
      { desc: "mata dadu bilangan prima", nA: 3, set: "\\{2, 3, 5\\}" },
      { desc: "mata dadu genap", nA: 3, set: "\\{2, 4, 6\\}" },
      { desc: "mata dadu faktor dari \\(6\\)", nA: 4, set: "\\{1, 2, 3, 6\\}" },
      { desc: "mata dadu lebih dari \\(4\\)", nA: 2, set: "\\{5, 6\\}" },
      { desc: "mata dadu kelipatan \\(3\\)", nA: 2, set: "\\{3, 6\\}" },
      { desc: "mata dadu kurang dari \\(5\\)", nA: 4, set: "\\{1, 2, 3, 4\\}" },
    ];
    const c = pick(cases);
    return {
      promptHtml: `Sebuah dadu bermata 6 dilempar sekali. Berapa peluang muncul <strong>${c.desc}</strong>?`,
      input: {
        type: "fraction",
        prefix: "\\(P(A) =\\)",
        hint: "Tulis sebagai pecahan (disarankan paling sederhana).",
      },
      check(panel) {
        const explain = `\\(A = ${c.set} \\implies n(A) = ${c.nA},\\; n(S) = 6\\). $$P(A) = \\frac{${c.nA}}{6} = ${fracLatex(c.nA, 6)}$$`;
        return checkFractionAnswer(panel, c.nA, 6, explain);
      },
    };
  }

  if (tipe === 2) {
    const merah = randInt(2, 6);
    const biru = randInt(2, 6);
    const hijau = randInt(1, 5);
    const total = merah + biru + hijau;
    const pickW = pick([
      { name: "merah", count: merah },
      { name: "biru", count: biru },
      { name: "hijau", count: hijau },
    ]);
    return {
      promptHtml: `Sebuah kantong berisi \\(${merah}\\) kelereng merah, \\(${biru}\\) kelereng biru, dan \\(${hijau}\\) kelereng hijau. Jika diambil 1 kelereng acak, berapa peluang terambil kelereng <strong>${pickW.name}</strong>?`,
      input: {
        type: "fraction",
        prefix: `\\(P(\\text{${pickW.name}}) =\\)`,
        hint: "Tulis dalam bentuk pecahan biasa.",
      },
      check(panel) {
        const explain = `\\(n(S) = ${merah} + ${biru} + ${hijau} = ${total}\\). $$P(\\text{${pickW.name}}) = \\frac{${pickW.count}}{${total}} = ${fracLatex(pickW.count, total)}$$`;
        return checkFractionAnswer(panel, pickW.count, total, explain);
      },
    };
  }

  const cases = [
    { desc: "keduanya angka (AA)", nA: 1, set: "\\{(A, A)\\}" },
    { desc: "tepat satu angka", nA: 2, set: "\\{(A, G), (G, A)\\}" },
    {
      desc: "paling sedikit satu gambar",
      nA: 3,
      set: "\\{(A, G), (G, A), (G, G)\\}",
    },
  ];
  const c = pick(cases);
  return {
    promptHtml: `Dua keping koin dilempar bersama-sama sekali. Berapa peluang muncul <strong>${c.desc}</strong>?`,
    input: {
      type: "fraction",
      prefix: "\\(P(A) =\\)",
      hint: "Ruang sampel 2 koin: {(A,A), (A,G), (G,A), (G,G)}.",
    },
    check(panel) {
      const explain = `\\(A = ${c.set} \\implies n(A) = ${c.nA},\\; n(S) = 4\\). $$P(A) = \\frac{${c.nA}}{4} = ${fracLatex(c.nA, 4)}$$`;
      return checkFractionAnswer(panel, c.nA, 4, explain);
    },
  };
}

function genCalcKomplemen() {
  const den = pick([5, 6, 8, 9, 10, 12]);
  const num = randInt(1, den - 1);
  const comp = den - num;
  const konteks = pick([
    { ev: "terjadinya hujan", notEv: "tidak terjadinya hujan" },
    {
      ev: "Aldo memenangkan permainan",
      notEv: "Aldo tidak memenangkan permainan",
    },
    { ev: "terambilnya bola merah", notEv: "terambilnya bola bukan merah" },
  ]);

  return {
    promptHtml: `Peluang ${konteks.ev} adalah \\(P(A) = \\frac{${num}}{${den}}\\). Berapa peluang <strong>${konteks.notEv}</strong> (\\(P(A^c)\\))?`,
    input: {
      type: "fraction",
      prefix: "\\(P(A^c) =\\)",
      hint: "Gunakan rumus P(Aᶜ) = 1 − P(A).",
    },
    check(panel) {
      const explain = `$$P(A^c) = 1 - \\frac{${num}}{${den}} = \\frac{${comp}}{${den}} = ${fracLatex(comp, den)}$$`;
      return checkFractionAnswer(panel, comp, den, explain);
    },
  };
}

function genCalcFrekRelatif() {
  const N = pick([20, 24, 30, 40, 50, 60, 80]);
  const f = randInt(Math.max(4, Math.floor(N * 0.15)), Math.floor(N * 0.8));
  const ctx = pick([
    `Sebuah koin dilempar sebanyak <strong>\\(${N}\\) kali</strong> dan muncul sisi angka sebanyak <strong>\\(${f}\\) kali</strong>. Tentukan frekuensi relatif munculnya sisi angka:`,
    `Sebuah dadu dilempar <strong>\\(${N}\\) kali</strong> dan mata dadu 6 muncul sebanyak <strong>\\(${f}\\) kali</strong>. Tentukan frekuensi relatif munculnya mata dadu 6:`,
    `Seorang atlet menendang penalti sebanyak <strong>\\(${N}\\) kali</strong> dan berhasil mencetak gol <strong>\\(${f}\\) kali</strong>. Tentukan frekuensi relatif gol tersebut:`,
  ]);

  return {
    promptHtml: ctx,
    input: {
      type: "fraction",
      prefix: "\\(f_r(A) =\\)",
      hint: "Rumus: f(A) dibagi total percobaan N (pecahan sederhana).",
    },
    check(panel) {
      const explain = `$$f_r(A) = \\frac{${f}}{${N}} = ${fracLatex(f, N)} \\approx ${fmtNumLatex(f / N)}$$`;
      return checkFractionAnswer(panel, f, N, explain);
    },
  };
}

function genCalcFrekHarapan() {
  const items = [
    {
      desc: "muncul mata dadu lebih dari \\(4\\) (\\(P = \\frac{2}{6} = \\frac{1}{3}\\))",
      pN: 1,
      pD: 3,
      ctx: "dadu",
    },
    {
      desc: "muncul mata dadu genap (\\(P = \\frac{3}{6} = \\frac{1}{2}\\))",
      pN: 1,
      pD: 2,
      ctx: "dadu",
    },
    {
      desc: "muncul mata dadu \\(5\\) (\\(P = \\frac{1}{6}\\))",
      pN: 1,
      pD: 6,
      ctx: "dadu",
    },
    {
      desc: "muncul keduanya angka pada 2 koin (\\(P = \\frac{1}{4}\\))",
      pN: 1,
      pD: 4,
      ctx: "2 koin",
    },
  ];
  const it = pick(items);
  const k = randInt(5, 25);
  const N = it.pD * k;
  const ans = it.pN * k;

  return {
    promptHtml: `Pada percobaan melempar ${it.ctx} sebanyak <strong>\\(${N}\\) kali</strong>, berapa <strong>frekuensi harapan</strong> ${it.desc}?`,
    input: {
      type: "number",
      prefix: "\\(F_h =\\)",
      placeholder: "kali",
      suffix: "kali",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan frekuensi harapan terlebih dahulu.",
        };
      const explain = `$$F_h = P(A) \\times N = \\frac{${it.pN}}{${it.pD}} \\times ${N} = ${ans}\\text{ kali}$$`;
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
// ALAT BANTU 1: KALKULATOR STATISTIK OTOMATIS (SESI 2)
// =======================================================
function pasangEventMiniStat() {
  document
    .getElementById("stat-calc-btn")
    .addEventListener("click", jalankanAlatStat);
  document.getElementById("stat-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      jalankanAlatStat();
    }
  });
}

function jalankanAlatStat() {
  const raw = document.getElementById("stat-input").value.trim();
  const out = document.getElementById("stat-out");
  out.classList.remove("err");

  if (!raw) {
    out.classList.add("err");
    out.textContent =
      "Masukkan minimal 4 angka yang dipisahkan koma (contoh: 6, 8, 7, 5, 9).";
    return;
  }

  const tokens = raw.includes(";") ? raw.split(";") : raw.split(/[,\s]+/);
  const nums = [];
  for (const tk of tokens) {
    const clean = tk.trim();
    if (!clean) continue;
    const n = parseIndoNumber(clean);
    if (n === null) {
      out.classList.add("err");
      out.textContent = `Nilai "${clean}" bukan angka yang valid. Pisahkan data dengan koma atau spasi.`;
      return;
    }
    nums.push(n);
  }

  if (nums.length < 4 || nums.length > 40) {
    out.classList.add("err");
    out.textContent =
      "Masukkan antara 4 sampai 40 angka agar kuartil dan statistik dapat dihitung dengan rapi.";
    return;
  }

  const st = calcStats(nums);
  const modusTxt = st.modeInfo.modes.length
    ? st.modeInfo.modes.map((m) => fmtID(m)).join(", ")
    : "Tidak ada";

  out.innerHTML =
    `<div><strong>Data Terurut (\\(n = ${st.n}\\)):</strong> \\(${st.sorted.map((v) => fmtNumLatex(v)).join(",\\; ")}\\)</div>` +
    `<div class="stat-result-grid">` +
    `<div class="stat-pill"><span class="stat-label">Mean (\\(\\bar{x}\\))</span><span class="stat-val">${fmtID(st.mean)}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Median (\\(Q_2\\))</span><span class="stat-val">${fmtID(st.q2)}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Modus (\\(Mo\\))</span><span class="stat-val">${modusTxt}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Jangkauan (\\(R\\))</span><span class="stat-val">${fmtID(st.range)}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Kuartil 1 (\\(Q_1\\))</span><span class="stat-val">${fmtID(st.q1)}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Kuartil 3 (\\(Q_3\\))</span><span class="stat-val">${fmtID(st.q3)}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Hamparan (\\(H\\))</span><span class="stat-val">${fmtID(st.hamparan)}</span></div>` +
    `<div class="stat-pill"><span class="stat-label">Simp. Kuartil (\\(Q_d\\))</span><span class="stat-val">${fmtID(st.qd)}</span></div>` +
    `</div>`;
  renderMath(out);
}

// =======================================================
// ALAT BANTU 2: SIMULATOR VISUAL LEMPAR DADU (SESI 4)
// =======================================================
function pasangEventMiniDice() {
  document.getElementById("dice-sim-btn").addEventListener("click", () => {
    const n = Number(document.getElementById("dice-rolls").value) || 30;
    lemparDaduSimulasi(n);
  });

  document.getElementById("dice-reset-btn").addEventListener("click", () => {
    diceCounts = [0, 0, 0, 0, 0, 0];
    diceTotal = 0;
    gambarGrafikDadu();
  });
}

function lemparDaduSimulasi(n) {
  for (let i = 0; i < n; i++) {
    const face = randInt(0, 5);
    diceCounts[face] += 1;
  }
  diceTotal += n;
  gambarGrafikDadu();
}

function gambarGrafikDadu() {
  const svg = document.getElementById("dice-svg");
  const out = document.getElementById("dice-out");

  const chartLeft = 40;
  const chartRight = 302;
  const chartTop = 22;
  const chartBottom = 152;
  const plotW = chartRight - chartLeft;
  const plotH = chartBottom - chartTop;
  const slot = plotW / 6;
  const barW = 28;
  const theoreticalPct = 100 / 6;

  const pcts = diceCounts.map((c) =>
    diceTotal > 0 ? (c / diceTotal) * 100 : 0,
  );
  const rawMax = Math.max(25, ...pcts, theoreticalPct + 6);
  const yMax = Math.ceil(rawMax / 5) * 5;
  const yOf = (pct) => chartBottom - (pct / yMax) * plotH;

  const parts = [];
  // Garis grid horizontal
  const tickStep = yMax <= 30 ? 10 : yMax <= 50 ? 10 : 20;
  for (let p = 0; p <= yMax; p += tickStep) {
    const y = yOf(p);
    parts.push(
      `<line x1="${chartLeft}" y1="${y.toFixed(1)}" x2="${chartRight}" y2="${y.toFixed(1)}" stroke="#f0e4b6" stroke-width="1" />`,
    );
    parts.push(
      `<text x="${chartLeft - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="600" fill="#7b533b">${p}%</text>`,
    );
  }

  // Batang tiap mata dadu 1-6
  for (let i = 0; i < 6; i++) {
    const pct = pcts[i];
    const h = (pct / yMax) * plotH;
    const x = chartLeft + slot * i + (slot - barW) / 2;
    const y = chartBottom - h;
    const cx = x + barW / 2;

    if (diceTotal > 0 && h > 0) {
      parts.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="5" fill="#fe5900" stroke="#432818" stroke-width="1.4" />`,
      );
      parts.push(
        `<text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#432818">${diceCounts[i]}x</text>`,
      );
    }
    parts.push(
      `<text x="${cx.toFixed(1)}" y="${chartBottom + 16}" text-anchor="middle" font-size="11" font-weight="700" fill="#432818">${i + 1}</text>`,
    );
  }

  // Sumbu X dan Y
  parts.push(
    `<line x1="${chartLeft}" y1="${chartBottom}" x2="${chartRight}" y2="${chartBottom}" stroke="#432818" stroke-width="2" />`,
  );
  parts.push(
    `<line x1="${chartLeft}" y1="${chartTop}" x2="${chartLeft}" y2="${chartBottom}" stroke="#432818" stroke-width="2" />`,
  );

  // Garis peluang teoretis 1/6 ≈ 16,7%
  const yTheo = yOf(theoreticalPct);
  parts.push(
    `<line x1="${chartLeft}" y1="${yTheo.toFixed(1)}" x2="${chartRight}" y2="${yTheo.toFixed(1)}" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="6 4" />`,
  );
  parts.push(
    `<text x="${chartRight}" y="${(yTheo - 5).toFixed(1)}" text-anchor="end" font-size="9" font-weight="700" fill="#1d4ed8" stroke="#fffef6" stroke-width="2.5" paint-order="stroke">Teori 16,7%</text>`,
  );
  parts.push(
    `<text x="171" y="182" text-anchor="middle" font-size="10.5" font-weight="700" fill="#7b533b">Mata Dadu</text>`,
  );

  svg.innerHTML = parts.join("");

  if (diceTotal === 0) {
    out.innerHTML =
      `<div><strong>Belum ada lemparan.</strong> Klik <strong>Lempar Dadu!</strong> untuk mengumpulkan percobaan dan melihat pergerakan frekuensi relatif.</div>` +
      `<div class="sim-legend">` +
      `<span class="legend-dot bar-swatch">Frekuensi Relatif</span>` +
      `<span class="legend-dot line-swatch">Peluang Teoretis (\\(\\frac{1}{6}\\))</span>` +
      `</div>`;
    renderMath(out);
    return;
  }

  let maxIdx = 0;
  let minIdx = 0;
  for (let i = 1; i < 6; i++) {
    if (diceCounts[i] > diceCounts[maxIdx]) maxIdx = i;
    if (diceCounts[i] < diceCounts[minIdx]) minIdx = i;
  }
  const avgDiff =
    pcts.reduce((acc, p) => acc + Math.abs(p - theoreticalPct), 0) / 6;

  out.innerHTML =
    `<div><strong>Total percobaan:</strong> \\(N = ${diceTotal}\\) lemparan</div>` +
    `<div><strong>Terbanyak:</strong> mata <strong>${maxIdx + 1}</strong> (\\(${diceCounts[maxIdx]}\\)x, \\(${fmtNumLatex(pcts[maxIdx])}\\%\\)) &nbsp;|&nbsp; <strong>Tersedikit:</strong> mata <strong>${minIdx + 1}</strong> (\\(${diceCounts[minIdx]}\\)x, \\(${fmtNumLatex(pcts[minIdx])}\\%\\))</div>` +
    `<div><strong>Rata-rata selisih dari teori (\\(16{,}7\\%\\)):</strong> \\(${fmtNumLatex(avgDiff)}\\%\\). Coba klik <em>Lempar Dadu!</em> lagi agar makin rapat!</div>` +
    `<div class="sim-legend">` +
    `<span class="legend-dot bar-swatch">Frekuensi Relatif</span>` +
    `<span class="legend-dot line-swatch">Peluang Teoretis (\\(\\frac{1}{6}\\))</span>` +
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
  tampilkanToast("Paket 20 soal Data & Peluang baru sudah siap!", "success");
}

function buatPaketKuis() {
  const cepat = [
    qCepat1DiagramDerajat(),
    qCepat2DiagramPersen(),
    qCepat3Mean(),
    qCepat4Median(),
    qCepat5Modus(),
    qCepat6Jangkauan(),
    qCepat7Kuartil(),
    qCepat8PeluangDadu(),
    qCepat9Komplemen(),
    qCepat10FrekRelatif(),
  ];

  const cerita = [
    qCerita11TabelNilai(),
    qCerita12DiagramBatang(),
    qCerita13DiagramEkskul(),
    qCerita14NilaiSusulan(),
    qCerita15MeanGabungan(),
    qCerita16KuartilCerita(),
    qCerita17Kelereng(),
    qCerita18DuaDadu(),
    qCerita19FrekRelatifHujan(),
    qCerita20FrekHarapan(),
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
function qCepat1DiagramDerajat() {
  const angles = [45, 54, 60, 72, 90, 108, 120, 135, 144];
  const angle = pick(angles);
  const d = 360 / gcd(angle, 360);
  const minM = Math.max(2, Math.ceil(40 / d));
  const maxM = Math.max(minM + 2, Math.floor(180 / d));
  const N = d * randInt(minM, maxM);
  const ans = (angle * N) / 360;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} siswa` },
    [
      { key: `${ans + 4}`, latex: `${ans + 4} siswa` },
      {
        key: `${Math.max(2, ans - 4)}`,
        latex: `${Math.max(2, ans - 4)} siswa`,
      },
      { key: `${ans + 2}`, latex: `${ans + 2} siswa` },
      { key: `${Math.round(N / 2)}`, latex: `${Math.round(N / 2)} siswa` },
    ],
    (g) => ({ key: `${ans + g * 5}`, latex: `${ans + g * 5} siswa` }),
  );

  return {
    topic: "Sajian Data",
    stem: `Pada diagram lingkaran berikut (total \\(${N}\\) siswa), banyak siswa pada juring berwarna oranye adalah...`,
    diagram: buildPieSvg(angle, `${angle}°`, `Total: ${N} siswa`),
    expr: null,
    ...mcq,
    explanation: `\\(\\frac{${angle}^\\circ}{360^\\circ} \\times ${N} = ${ans}\\) siswa.`,
  };
}

function qCepat2DiagramPersen() {
  const pct = pick([15, 20, 25, 30, 35, 40, 45]);
  const d = 100 / gcd(pct, 100);
  const minM = Math.max(2, Math.ceil(40 / d));
  const maxM = Math.max(minM + 2, Math.floor(200 / d));
  const N = d * randInt(minM, maxM);
  const ans = (pct * N) / 100;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} orang` },
    [
      { key: `${ans + 5}`, latex: `${ans + 5} orang` },
      {
        key: `${Math.max(3, ans - 5)}`,
        latex: `${Math.max(3, ans - 5)} orang`,
      },
      { key: `${ans + 10}`, latex: `${ans + 10} orang` },
      { key: `${Math.round(ans / 2)}`, latex: `${Math.round(ans / 2)} orang` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `${ans + g * 3} orang` }),
  );

  return {
    topic: "Sajian Data",
    stem: `Sebuah diagram lingkaran menunjukkan \\(${pct}\\%\\) dari \\(${N}\\) responden menyukai olahraga lari. Banyak responden tersebut adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(\\frac{${pct}}{100} \\times ${N} = ${ans}\\) orang.`,
  };
}

function qCepat3Mean() {
  const len = pick([5, 6, 7]);
  const { arr, mean } = makeCleanMeanDataset(len, 6, 9);
  const sum = arr.reduce((a, b) => a + b, 0);

  const mcq = buildMcq(
    { key: `${mean}`, latex: `\\(${mean}\\)` },
    [
      { key: `${mean + 1}`, latex: `\\(${mean + 1}\\)` },
      {
        key: `${Math.max(1, mean - 1)}`,
        latex: `\\(${Math.max(1, mean - 1)}\\)`,
      },
      { key: `${mean + 0.5}`, latex: `\\(${fmtNumLatex(mean + 0.5)}\\)` },
      { key: `${mean - 0.5}`, latex: `\\(${fmtNumLatex(mean - 0.5)}\\)` },
    ],
    (g) => ({ key: `${mean + g + 1}`, latex: `\\(${mean + g + 1}\\)` }),
  );

  return {
    topic: "Pemusatan Data",
    stem: `Rata-rata (mean) dari data berikut adalah...`,
    expr: arr.join(",\\; "),
    ...mcq,
    explanation: `\\(\\bar{x} = \\frac{${arr.join(" + ")}}{${len}} = \\frac{${sum}}{${len}} = ${mean}\\).`,
  };
}

function qCepat4Median() {
  const len = pick([6, 7, 8, 9]);
  const arr = Array.from({ length: len }, () => randInt(3, 14));
  const st = calcStats(arr);
  const ans = st.q2;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtNumLatex(ans)}\\)` },
    [
      { key: `${ans + 0.5}`, latex: `\\(${fmtNumLatex(ans + 0.5)}\\)` },
      {
        key: `${Math.max(1, ans - 0.5)}`,
        latex: `\\(${fmtNumLatex(Math.max(1, ans - 0.5))}\\)`,
      },
      { key: `${ans + 1}`, latex: `\\(${fmtNumLatex(ans + 1)}\\)` },
      {
        key: `${Math.max(1, ans - 1)}`,
        latex: `\\(${fmtNumLatex(Math.max(1, ans - 1))}\\)`,
      },
    ],
    (g) => ({
      key: `${ans + g * 1.5}`,
      latex: `\\(${fmtNumLatex(ans + g * 1.5)}\\)`,
    }),
  );

  return {
    topic: "Pemusatan Data",
    stem: `Median (nilai tengah) dari kumpulan data berikut adalah...`,
    expr: arr.join(",\\; "),
    ...mcq,
    explanation: `Urutkan data: \\(${st.sorted.join(",\\; ")}\\). Mediannya adalah \\(${fmtNumLatex(ans)}\\).`,
  };
}

function qCepat5Modus() {
  const len = pick([8, 9, 10]);
  const { arr, modeVal, modeCount } = makeUniqueModeDataset(len, 4, 10);

  const mcq = buildMcq(
    { key: `${modeVal}`, latex: `\\(${modeVal}\\)` },
    [
      { key: `${modeVal + 1}`, latex: `\\(${modeVal + 1}\\)` },
      {
        key: `${Math.max(1, modeVal - 1)}`,
        latex: `\\(${Math.max(1, modeVal - 1)}\\)`,
      },
      { key: `${modeVal + 2}`, latex: `\\(${modeVal + 2}\\)` },
      {
        key: `${Math.max(1, modeVal - 2)}`,
        latex: `\\(${Math.max(1, modeVal - 2)}\\)`,
      },
    ],
    (g) => ({ key: `${modeVal + g + 2}`, latex: `\\(${modeVal + g + 2}\\)` }),
  );

  return {
    topic: "Pemusatan Data",
    stem: `Modus dari data berikut adalah...`,
    expr: arr.join(",\\; "),
    ...mcq,
    explanation: `Nilai \\(${modeVal}\\) muncul paling sering (${modeCount} kali).`,
  };
}

function qCepat6Jangkauan() {
  const len = pick([7, 8, 9]);
  const arr = Array.from({ length: len }, () => randInt(10, 42));
  const st = calcStats(arr);
  const ans = st.range;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}\\)` },
    [
      { key: `${ans + 2}`, latex: `\\(${ans + 2}\\)` },
      {
        key: `${Math.max(1, ans - 2)}`,
        latex: `\\(${Math.max(1, ans - 2)}\\)`,
      },
      { key: `${ans + 1}`, latex: `\\(${ans + 1}\\)` },
      {
        key: `${Math.max(1, ans - 1)}`,
        latex: `\\(${Math.max(1, ans - 1)}\\)`,
      },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `\\(${ans + g * 3}\\)` }),
  );

  return {
    topic: "Penyebaran Data",
    stem: `Jangkauan (range) dari data berikut adalah...`,
    expr: arr.join(",\\; "),
    ...mcq,
    explanation: `Data terbesar \\(= ${st.sorted[len - 1]}\\), data terkecil \\(= ${st.sorted[0]}\\). Jadi \\(R = ${st.sorted[len - 1]} - ${st.sorted[0]} = ${ans}\\).`,
  };
}

function qCepat7Kuartil() {
  const len = pick([7, 8, 9]);
  const arr = Array.from({ length: len }, () => randInt(4, 18));
  const st = calcStats(arr);
  const askQ1 = Math.random() < 0.5;
  const ans = askQ1 ? st.q1 : st.q3;
  const lbl = askQ1 ? "Q_1" : "Q_3";
  const nama = askQ1 ? "kuartil bawah (\\(Q_1\\))" : "kuartil atas (\\(Q_3\\))";

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtNumLatex(ans)}\\)` },
    [
      { key: `${st.q2}`, latex: `\\(${fmtNumLatex(st.q2)}\\)` },
      { key: `${ans + 0.5}`, latex: `\\(${fmtNumLatex(ans + 0.5)}\\)` },
      {
        key: `${Math.max(1, ans - 0.5)}`,
        latex: `\\(${fmtNumLatex(Math.max(1, ans - 0.5))}\\)`,
      },
      { key: `${ans + 1}`, latex: `\\(${fmtNumLatex(ans + 1)}\\)` },
    ],
    (g) => ({
      key: `${ans + g * 1.5}`,
      latex: `\\(${fmtNumLatex(ans + g * 1.5)}\\)`,
    }),
  );

  return {
    topic: "Penyebaran Data",
    stem: `Nilai ${nama} dari data berikut adalah...`,
    expr: arr.join(",\\; "),
    ...mcq,
    explanation: `Urutkan data: \\(${st.sorted.join(",\\; ")}\\). Belahan ${askQ1 ? "kiri" : "kanan"}: \\(${(askQ1 ? st.lower : st.upper).join(",\\; ")}\\), sehingga \\(${lbl} = ${fmtNumLatex(ans)}\\).`,
  };
}

function qCepat8PeluangDadu() {
  const cases = [
    {
      stem: "Peluang muncul mata dadu bilangan prima pada pelemparan 1 dadu adalah...",
      nA: 3,
      nS: 6,
      set: "\\{2, 3, 5\\}",
    },
    {
      stem: "Peluang muncul mata dadu faktor dari \\(6\\) pada pelemparan 1 dadu adalah...",
      nA: 4,
      nS: 6,
      set: "\\{1, 2, 3, 6\\}",
    },
    {
      stem: "Peluang muncul mata dadu lebih dari \\(4\\) pada pelemparan 1 dadu adalah...",
      nA: 2,
      nS: 6,
      set: "\\{5, 6\\}",
    },
    {
      stem: "Peluang muncul tepat satu angka pada pelemparan 2 koin bersamaan adalah...",
      nA: 2,
      nS: 4,
      set: "\\{(A, G), (G, A)\\}",
    },
    {
      stem: "Peluang muncul paling sedikit satu gambar pada pelemparan 2 koin adalah...",
      nA: 3,
      nS: 4,
      set: "\\{(A, G), (G, A), (G, G)\\}",
    },
  ];
  const c = pick(cases);
  const f = simplifyFrac(c.nA, c.nS);
  const mk = (n, d) => {
    const s = simplifyFrac(n, d);
    return { key: `${s.n}/${s.d}`, latex: `\\(${fracLatex(s.n, s.d)}\\)` };
  };

  const mcq = buildMcq(
    mk(f.n, f.d),
    [mk(1, 6), mk(1, 3), mk(1, 2), mk(2, 3), mk(1, 4), mk(3, 4)],
    (g) => mk(1, g + 4),
  );

  return {
    topic: "Peluang",
    stem: c.stem,
    expr: null,
    ...mcq,
    explanation: `\\(A = ${c.set}\\), sehingga \\(P(A) = \\frac{${c.nA}}{${c.nS}} = ${fracLatex(c.nA, c.nS)}\\).`,
  };
}

function qCepat9Komplemen() {
  const den = pick([5, 6, 8, 9, 10, 12]);
  const num = randInt(1, den - 1);
  const comp = den - num;
  const mk = (n, d) => {
    const s = simplifyFrac(n, d);
    return { key: `${s.n}/${s.d}`, latex: `\\(${fracLatex(s.n, s.d)}\\)` };
  };

  const mcq = buildMcq(
    mk(comp, den),
    [
      mk(num, den),
      mk(Math.max(1, comp - 1), den),
      mk(Math.min(den - 1, comp + 1), den),
      mk(1, den),
    ],
    (g) => mk(g, den + 1),
  );

  return {
    topic: "Peluang",
    stem: `Jika peluang terjadinya kejadian \\(A\\) adalah \\(P(A) = \\frac{${num}}{${den}}\\), maka peluang komplemennya \\(P(A^c)\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(P(A^c) = 1 - \\frac{${num}}{${den}} = \\frac{${comp}}{${den}} = ${fracLatex(comp, den)}\\).`,
  };
}

function qCepat10FrekRelatif() {
  const N = pick([20, 25, 40, 50]);
  const f = pick([6, 8, 9, 10, 12, 14, 15, 16, 18, 22]).valueOf();
  const safeF = f < N ? f : Math.floor(N / 2);
  const s = simplifyFrac(safeF, N);
  const mk = (n, d) => {
    const q = simplifyFrac(n, d);
    return { key: `${q.n}/${q.d}`, latex: `\\(${fracLatex(q.n, q.d)}\\)` };
  };

  const mcq = buildMcq(
    mk(s.n, s.d),
    [
      mk(N - safeF, N),
      mk(safeF + 2, N),
      mk(Math.max(1, safeF - 2), N),
      mk(safeF, N * 2),
    ],
    (g) => mk(safeF + g, N + 5),
  );

  return {
    topic: "Peluang",
    stem: `Dalam percobaan melempar koin sebanyak \\(${N}\\) kali, sisi gambar muncul \\(${safeF}\\) kali. Frekuensi relatif munculnya gambar adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(f_r(\\text{gambar}) = \\frac{${safeF}}{${N}} = ${fracLatex(safeF, N)} = ${fmtNumLatex(safeF / N)}\\).`,
  };
}

// --- 10 Generator Soal Cerita (Bagian B) ---
function qCerita11TabelNilai() {
  const vals = [50, 60, 70, 80, 90, 100];
  const freqs = vals.map(() => randInt(2, 7));
  const kkm = pick([70, 75, 80]);
  const askLulus = Math.random() < 0.6;
  const ans = vals.reduce((acc, v, i) => {
    if (askLulus ? v >= kkm : v < kkm) return acc + freqs[i];
    return acc;
  }, 0);
  const total = freqs.reduce((a, b) => a + b, 0);

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} siswa` },
    [
      { key: `${total - ans}`, latex: `${total - ans} siswa` },
      { key: `${ans + 2}`, latex: `${ans + 2} siswa` },
      {
        key: `${Math.max(1, ans - 2)}`,
        latex: `${Math.max(1, ans - 2)} siswa`,
      },
      { key: `${ans + 4}`, latex: `${ans + 4} siswa` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `${ans + g * 3} siswa` }),
  );

  return {
    topic: "Sajian Data",
    stem: `Tabel berikut memuat nilai ulangan Matematika kelas IX. Jika KKM adalah \\(${kkm}\\), banyak siswa yang <strong>${askLulus ? "tuntas (nilai ≥ KKM)" : "remedial (nilai < KKM)"}</strong> adalah...`,
    diagram: buildFreqTableHtml(
      "Nilai",
      "Frekuensi",
      vals.map((v, i) => ({ label: v, freq: freqs[i] })),
    ),
    expr: null,
    ...mcq,
    explanation: `Total seluruh siswa \\(= ${total}\\). Jumlahkan frekuensi dengan nilai \\(${askLulus ? `\\ge ${kkm}` : `\\lt ${kkm}`}\\), diperoleh <strong>${ans} siswa</strong>.`,
  };
}

function qCerita12DiagramBatang() {
  const labels = ["Sen", "Sel", "Rab", "Kam", "Jum"];
  const values = labels.map(() => 5 * randInt(3, 10));
  if (Math.max(...values) === Math.min(...values)) values[2] += 10;
  const maxV = Math.max(...values);
  const minV = Math.min(...values);
  const ans = maxV - minV;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} buku` },
    [
      { key: `${ans + 5}`, latex: `${ans + 5} buku` },
      { key: `${Math.max(5, ans - 5)}`, latex: `${Math.max(5, ans - 5)} buku` },
      { key: `${maxV}`, latex: `${maxV} buku` },
      { key: `${ans + 10}`, latex: `${ans + 10} buku` },
    ],
    (g) => ({ key: `${ans + g * 5 + 10}`, latex: `${ans + g * 5 + 10} buku` }),
  );

  return {
    topic: "Sajian Data",
    stem: `Diagram batang berikut menunjukkan jumlah buku yang dipinjam di perpustakaan selama 5 hari. Selisih peminjaman terbanyak dan tersedikit adalah...`,
    diagram: buildBarSvg(labels, values, "Buku Dipinjam per Hari"),
    expr: null,
    ...mcq,
    explanation: `Peminjaman terbanyak \\(= ${maxV}\\) buku, tersedikit \\(= ${minV}\\) buku. Selisih \\(= ${maxV} - ${minV} = ${ans}\\) buku.`,
  };
}

function qCerita13DiagramEkskul() {
  const pA = pick([20, 25, 30]);
  const pB = pick([15, 20, 25]);
  const pC = 100 - pA - pB;
  const total = pick([40, 60, 80, 100, 120]);
  const cntA = (pA * total) / 100;
  const ans = (pC * total) / 100;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} siswa` },
    [
      { key: `${cntA}`, latex: `${cntA} siswa` },
      { key: `${ans + 4}`, latex: `${ans + 4} siswa` },
      {
        key: `${Math.max(2, ans - 4)}`,
        latex: `${Math.max(2, ans - 4)} siswa`,
      },
      { key: `${ans + 6}`, latex: `${ans + 6} siswa` },
    ],
    (g) => ({ key: `${ans + g * 5}`, latex: `${ans + g * 5} siswa` }),
  );

  return {
    topic: "Sajian Data",
    stem: `Dari survei ekskul terhadap \\(${total}\\) siswa dalam diagram lingkaran, \\(${pA}\\%\\) memilih Futsal, \\(${pB}\\%\\) memilih Basket, dan sisanya memilih Musik. Banyak siswa yang memilih <strong>Musik</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `Persentase Musik \\(= 100\\% - (${pA}\\% + ${pB}\\%) = ${pC}\\%\\). Jadi banyak siswa \\(= \\frac{${pC}}{100} \\times ${total} = ${ans}\\) siswa.`,
  };
}

function qCerita14NilaiSusulan() {
  const n = pick([7, 8, 9, 11, 14]);
  const meanLama = randInt(70, 82);
  let delta = pick([-2, -1, 1, 2]);
  let nilaiBaru = meanLama + (n + 1) * delta;
  if (nilaiBaru < 45 || nilaiBaru > 100) {
    delta = nilaiBaru > 100 ? -1 : 1;
    nilaiBaru = meanLama + (n + 1) * delta;
  }
  const meanBaru = meanLama + delta;

  const mcq = buildMcq(
    { key: `${nilaiBaru}`, latex: `\\(${nilaiBaru}\\)` },
    [
      { key: `${meanBaru}`, latex: `\\(${meanBaru}\\)` },
      { key: `${nilaiBaru + 2}`, latex: `\\(${nilaiBaru + 2}\\)` },
      {
        key: `${Math.max(30, nilaiBaru - 2)}`,
        latex: `\\(${Math.max(30, nilaiBaru - 2)}\\)`,
      },
      {
        key: `${meanLama + n * delta}`,
        latex: `\\(${meanLama + n * delta}\\)`,
      },
    ],
    (g) => ({
      key: `${nilaiBaru + g * 3}`,
      latex: `\\(${nilaiBaru + g * 3}\\)`,
    }),
  );

  return {
    topic: "Pemusatan Data",
    stem: `Rata-rata nilai ulangan \\(${n}\\) siswa adalah \\(${meanLama}\\). Setelah 1 siswa mengikuti ulangan susulan, rata-ratanya menjadi \\(${meanBaru}\\). Nilai siswa yang mengikuti ulangan susulan tersebut adalah...`,
    expr: null,
    ...mcq,
    explanation: `Jumlah awal \\(= ${n} \\times ${meanLama} = ${n * meanLama}\\). Jumlah baru \\(= ${n + 1} \\times ${meanBaru} = ${(n + 1) * meanBaru}\\). Nilai susulan \\(= ${(n + 1) * meanBaru} - ${n * meanLama} = ${nilaiBaru}\\).`,
  };
}

function qCerita15MeanGabungan() {
  const [n1, n2] = pick([
    [10, 15],
    [12, 18],
    [15, 25],
    [20, 30],
    [10, 20],
  ]);
  const total = n1 + n2;
  const step = total / gcd(n2, total);
  const x1 = randInt(70, 82);
  let mult = pick([-2, -1, 1, 2]);
  if (x1 + step * mult > 95 || x1 + step * mult < 60) mult = -mult;
  const x2 = x1 + step * mult;
  const ans = (n1 * x1 + n2 * x2) / total;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtNumLatex(ans)}\\)` },
    [
      { key: `${(x1 + x2) / 2}`, latex: `\\(${fmtNumLatex((x1 + x2) / 2)}\\)` },
      { key: `${ans + 1}`, latex: `\\(${fmtNumLatex(ans + 1)}\\)` },
      { key: `${ans - 1}`, latex: `\\(${fmtNumLatex(ans - 1)}\\)` },
      { key: `${ans + 2}`, latex: `\\(${fmtNumLatex(ans + 2)}\\)` },
    ],
    (g) => ({
      key: `${ans + g + 2}`,
      latex: `\\(${fmtNumLatex(ans + g + 2)}\\)`,
    }),
  );

  return {
    topic: "Pemusatan Data",
    stem: `Di kelas IX-A, nilai rata-rata \\(${n1}\\) siswa putra adalah \\(${x1}\\), sedangkan rata-rata \\(${n2}\\) siswa putri adalah \\(${x2}\\). Nilai rata-rata gabungan seluruh siswa di kelas tersebut adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(\\bar{x}_{\\text{gab}} = \\frac{${n1}(${x1}) + ${n2}(${x2})}{${n1} + ${n2}} = \\frac{${n1 * x1 + n2 * x2}}{${total}} = ${fmtNumLatex(ans)}\\).`,
  };
}

function qCerita16KuartilCerita() {
  const arr = Array.from({ length: 7 }, () => randInt(25, 36));
  const st = calcStats(arr);
  const askQd = Math.random() < 0.5;
  const ans = askQd ? st.qd : st.hamparan;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtNumLatex(ans)}^\\circ\\text{C}\\)` },
    [
      {
        key: `${askQd ? st.hamparan : st.qd}`,
        latex: `\\(${fmtNumLatex(askQd ? st.hamparan : st.qd)}^\\circ\\text{C}\\)`,
      },
      {
        key: `${st.range}`,
        latex: `\\(${fmtNumLatex(st.range)}^\\circ\\text{C}\\)`,
      },
      {
        key: `${ans + 1}`,
        latex: `\\(${fmtNumLatex(ans + 1)}^\\circ\\text{C}\\)`,
      },
      {
        key: `${Math.max(0.5, ans - 0.5)}`,
        latex: `\\(${fmtNumLatex(Math.max(0.5, ans - 0.5))}^\\circ\\text{C}\\)`,
      },
    ],
    (g) => ({
      key: `${ans + g + 1}`,
      latex: `\\(${fmtNumLatex(ans + g + 1)}^\\circ\\text{C}\\)`,
    }),
  );

  return {
    topic: "Penyebaran Data",
    stem: `Catatan suhu siang selama 7 hari (dalam \\(^\\circ\\text{C}\\)) adalah: \\(${arr.join(",\\; ")}\\). Nilai <strong>${askQd ? "simpangan kuartil (\\(Q_d\\))" : "jangkauan interkuartil / hamparan (\\(H\\))"}</strong> data tersebut adalah...`,
    expr: null,
    ...mcq,
    explanation: `Urutkan: \\(${st.sorted.join(",\\; ")}\\). \\(Q_1 = ${fmtNumLatex(st.q1)}\\), \\(Q_3 = ${fmtNumLatex(st.q3)}\\). \\(H = ${fmtNumLatex(st.hamparan)}\\) dan \\(Q_d = \\frac{1}{2}(${fmtNumLatex(st.hamparan)}) = ${fmtNumLatex(st.qd)}\\).`,
  };
}

function qCerita17Kelereng() {
  const m = randInt(3, 7);
  const b = randInt(3, 7);
  const h = randInt(2, 5);
  const total = m + b + h;
  const askNot = Math.random() < 0.5;
  const nA = askNot ? b + h : m;
  const mk = (n, d) => {
    const s = simplifyFrac(n, d);
    return { key: `${s.n}/${s.d}`, latex: `\\(${fracLatex(s.n, s.d)}\\)` };
  };

  const mcq = buildMcq(
    mk(nA, total),
    [
      mk(askNot ? m : b + h, total),
      mk(b, total),
      mk(h, total),
      mk(nA + 1, total),
    ],
    (g) => mk(g, total + 1),
  );

  return {
    topic: "Peluang",
    stem: `Sebuah kotak berisi \\(${m}\\) bola merah, \\(${b}\\) bola biru, dan \\(${h}\\) bola hijau. Jika diambil 1 bola secara acak, peluang terambil bola <strong>${askNot ? "bukan merah" : "merah"}</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `Total bola \\(n(S) = ${m} + ${b} + ${h} = ${total}\\). \\(P = \\frac{${nA}}{${total}} = ${fracLatex(nA, total)}\\).`,
  };
}

function qCerita18DuaDadu() {
  const pool = [
    {
      txt: "berjumlah \\(7\\)",
      nA: 6,
      note: "(1,6), (2,5), (3,4), (4,3), (5,2), (6,1)",
    },
    { txt: "berjumlah \\(9\\)", nA: 4, note: "(3,6), (4,5), (5,4), (6,3)" },
    { txt: "berjumlah \\(10\\)", nA: 3, note: "(4,6), (5,5), (6,4)" },
    {
      txt: "berjumlah lebih dari \\(9\\)",
      nA: 6,
      note: "jumlah 10, 11, atau 12",
    },
    {
      txt: "berjumlah kurang dari \\(5\\)",
      nA: 6,
      note: "jumlah 2, 3, atau 4",
    },
    { txt: "bermata sama (kembar)", nA: 6, note: "(1,1) sampai (6,6)" },
  ];
  const c = pick(pool);
  const mk = (n, d) => {
    const s = simplifyFrac(n, d);
    return { key: `${s.n}/${s.d}`, latex: `\\(${fracLatex(s.n, s.d)}\\)` };
  };

  const mcq = buildMcq(
    mk(c.nA, 36),
    [mk(1, 6), mk(1, 9), mk(1, 12), mk(5, 36), mk(1, 4)],
    (g) => mk(g, 18),
  );

  return {
    topic: "Peluang",
    stem: `Dua buah dadu bermata 6 dilempar bersama-sama sekali. Peluang muncul kedua mata dadu <strong>${c.txt}</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(n(S) = 36\\), kejadian yang memenuhi ada \\(${c.nA}\\) pasangan (${c.note}). Jadi \\(P(A) = \\frac{${c.nA}}{36} = ${fracLatex(c.nA, 36)}\\).`,
  };
}

function qCerita19FrekRelatifHujan() {
  const total = pick([20, 40, 50, 100]);
  const f = pick([6, 8, 10, 12, 14, 15, 18]).valueOf();
  const safeF = f < total ? f : 12;
  const pct = Number(((safeF / total) * 100).toFixed(1));
  const askPct = Math.random() < 0.5;

  if (askPct) {
    const mcq = buildMcq(
      { key: `${pct}`, latex: `\\(${fmtNumLatex(pct)}\\%\\)` },
      [
        { key: `${100 - pct}`, latex: `\\(${fmtNumLatex(100 - pct)}\\%\\)` },
        { key: `${pct + 5}`, latex: `\\(${fmtNumLatex(pct + 5)}\\%\\)` },
        {
          key: `${Math.max(2, pct - 5)}`,
          latex: `\\(${fmtNumLatex(Math.max(2, pct - 5))}\\%\\)`,
        },
        { key: `${pct + 10}`, latex: `\\(${fmtNumLatex(pct + 10)}\\%\\)` },
      ],
      (g) => ({
        key: `${pct + g * 4}`,
        latex: `\\(${fmtNumLatex(pct + g * 4)}\\%\\)`,
      }),
    );
    return {
      topic: "Peluang",
      stem: `Dari pemeriksaan \\(${total}\\) lampu produksi, ditemukan \\(${safeF}\\) lampu rusak. Frekuensi relatif terambilnya lampu rusak (dalam persen) adalah...`,
      expr: null,
      ...mcq,
      explanation: `\\(f_r = \\frac{${safeF}}{${total}} \\times 100\\% = ${fmtNumLatex(pct)}\\%\\).`,
    };
  }

  const mk = (n, d) => {
    const s = simplifyFrac(n, d);
    return { key: `${s.n}/${s.d}`, latex: `\\(${fracLatex(s.n, s.d)}\\)` };
  };
  const mcq = buildMcq(
    mk(safeF, total),
    [
      mk(total - safeF, total),
      mk(safeF + 2, total),
      mk(Math.max(1, safeF - 2), total),
      mk(1, 5),
    ],
    (g) => mk(safeF + g, total + 10),
  );
  return {
    topic: "Peluang",
    stem: `Dari pemeriksaan \\(${total}\\) lampu produksi, ditemukan \\(${safeF}\\) lampu rusak. Frekuensi relatif terambilnya lampu rusak adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(f_r = \\frac{${safeF}}{${total}} = ${fracLatex(safeF, total)}\\).`,
  };
}

function qCerita20FrekHarapan() {
  const pool = [
    {
      stem: (N) =>
        `Sebuah dadu dilempar sebanyak \\(${N}\\) kali. Frekuensi harapan muncul mata dadu faktor dari \\(6\\) adalah...`,
      pN: 4,
      pD: 6,
    },
    {
      stem: (N) =>
        `Dua buah koin dilempar bersama sebanyak \\(${N}\\) kali. Frekuensi harapan muncul keduanya gambar adalah...`,
      pN: 1,
      pD: 4,
    },
    {
      stem: (N) =>
        `Sebuah dadu dilempar sebanyak \\(${N}\\) kali. Frekuensi harapan muncul mata dadu kelipatan \\(3\\) adalah...`,
      pN: 2,
      pD: 6,
    },
    {
      stem: (N) =>
        `Peluang seorang pemanah mengenai sasaran adalah \\(\\frac{3}{5}\\). Dari \\(${100}\\) kali tembakan, frekuensi harapan mengenai sasaran adalah...`,
      pN: 3,
      pD: 5,
      fixedN: 100,
    },
  ];
  const item = pick(pool);
  const k = randInt(10, 30);
  const N = item.fixedN || item.pD * k;
  const ans = (item.pN * N) / item.pD;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} kali` },
    [
      { key: `${ans + 10}`, latex: `${ans + 10} kali` },
      {
        key: `${Math.max(5, ans - 10)}`,
        latex: `${Math.max(5, ans - 10)} kali`,
      },
      { key: `${N - ans}`, latex: `${N - ans} kali` },
      { key: `${ans + 5}`, latex: `${ans + 5} kali` },
    ],
    (g) => ({ key: `${ans + g * 8}`, latex: `${ans + g * 8} kali` }),
  );

  return {
    topic: "Peluang",
    stem: item.stem(N),
    expr: null,
    ...mcq,
    explanation: `\\(F_h = P(A) \\times N = ${fracLatex(item.pN, item.pD)} \\times ${N} = ${ans}\\) kali.`,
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
      ? "Konsep Data & Peluang Sudah Kamu Kuasai!"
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

  // Kirim skor ke Google Apps Script (Kolom L: Skor Peluang)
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
      materi: "peluang",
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
