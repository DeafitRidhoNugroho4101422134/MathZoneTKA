// =======================================================
// KONFIGURASI GOOGLE APPS SCRIPT (SAMAKAN DENGAN menu.js)
// =======================================================
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby97jJCSdu9C_I8UyF0KZswQGox16U-9s-e3yq2IpPKdvX6wwDlemlUDLQkHkcZoylV/exec";

const SESSION_KEY = "mathzone_session";
const LEGACY_NAME_KEY = "mathzone_asas1_siswa";
const BEST_SCORE_KEY = "mathzone_bilangan_best";
const REQUEST_TIMEOUT_MS = 9000;

const CALC_PANELS = ["sifat", "operasi", "faktor", "rasio"];
const calcState = {
  sifat: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  operasi: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  faktor: {
    mode: "semua",
    current: null,
    correct: 0,
    total: 0,
    selectedChoice: null,
  },
  rasio: {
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
  pasangEventMiniFaktor();
  pasangEventKuis();

  // Muat soal awal di setiap kalkulator latihan + pengurai contoh 60
  CALC_PANELS.forEach((panel) => muatSoalKalkulator(panel));
  jalankanPenguraiFaktor();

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
// UTILITAS MATEMATIKA & FORMATTING
// =======================================================
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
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

function simplifyFrac(num, den) {
  if (den === 0) return { num: 0, den: 1 };
  let n = Math.round(num);
  let d = Math.round(den);
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) return { num: 0, den: 1 };
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

function fracLatex(num, den) {
  const f = simplifyFrac(num, den);
  if (f.den === 1) return `${f.num}`;
  if (f.num < 0) return `-\\frac{${Math.abs(f.num)}}{${f.den}}`;
  return `\\frac{${f.num}}{${f.den}}`;
}

function fracRawLatex(num, den) {
  if (num < 0) return `-\\frac{${Math.abs(num)}}{${den}}`;
  return `\\frac{${num}}{${den}}`;
}

function fmtID(n) {
  return new Intl.NumberFormat("id-ID").format(n);
}

function fmtRp(n) {
  return `Rp${fmtID(n)}`;
}

function fmtNumLatex(n) {
  if (Number.isInteger(n)) return fmtID(n);
  return String(n).replace(".", "{,}");
}

function primeFactorize(n) {
  let val = Math.round(n);
  const res = [];
  let p = 2;
  while (p * p <= val) {
    if (val % p === 0) {
      let e = 0;
      while (val % p === 0) {
        val /= p;
        e++;
      }
      res.push({ p, e });
    }
    p = p === 2 ? 3 : p + 2;
  }
  if (val > 1) res.push({ p: val, e: 1 });
  return res;
}

function factorLatex(factors) {
  if (!factors.length) return "1";
  return factors
    .map(({ p, e }) => (e === 1 ? `${p}` : `${p}^{${e}}`))
    .join(" \\times ");
}

function factorMap(n) {
  const map = {};
  primeFactorize(n).forEach(({ p, e }) => {
    map[p] = e;
  });
  return map;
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

function wrapSigned(n) {
  return n < 0 ? `(${n})` : `${n}`;
}

function roundTo(n, step) {
  return Math.round(n / step) * step;
}

function parseIndoNumber(raw) {
  const s = String(raw ?? "")
    .trim()
    .replace(/\s+/g, "");
  if (!s) return null;
  // Format ribuan Indonesia: 1.000 atau 1.250.000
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
  while (map.size < 4 && guard < 25) {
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
      // Abaikan jika ada ekspresi sementara yang belum siap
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

  // Event pilihan tombol cepat (<, =, >)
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

  if (spec.type === "fraction") {
    return `
      <div class="calc-input-row">
        <span class="calc-inline-label">\\(=\\)</span>
        <div class="frac-input-wrap">
          <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-num" placeholder="atas" autocomplete="off" aria-label="Pembilang" />
          <span class="frac-bar"></span>
          <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-den" placeholder="bawah" autocomplete="off" aria-label="Penyebut" />
        </div>
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "power") {
    return `
      <div class="calc-input-row">
        <span class="calc-inline-label">\\(=\\)</span>
        <div class="power-input-pair">
          <span class="power-base-label">${spec.base}</span>
          <input type="text" inputmode="numeric" class="calc-num-input power-exp-input" id="in-${panel}-exp" placeholder="?" autocomplete="off" aria-label="Pangkat" />
        </div>
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "root") {
    return `
      <div class="calc-input-row">
        <span class="calc-inline-label">\\(=\\)</span>
        <div class="root-input-pair">
          <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-k" placeholder="k" autocomplete="off" aria-label="Bilangan di luar akar" />
          <span class="root-symbol">&radic;</span>
          <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-r" placeholder="r" autocomplete="off" aria-label="Bilangan di dalam akar" />
        </div>
      </div>
      ${spec.hint ? `<p class="calc-hint">${spec.hint}</p>` : ""}
    `;
  }

  if (spec.type === "factors") {
    const slots = spec.primes
      .map(
        (p, idx) => `
          ${idx > 0 ? `<span class="factor-times">&times;</span>` : ""}
          <div class="factor-slot">
            <span class="factor-base">${p}</span>
            <input type="text" inputmode="numeric" class="calc-num-input" id="in-${panel}-p${p}" placeholder="0" autocomplete="off" aria-label="Pangkat dari ${p}" />
          </div>
        `,
      )
      .join("");
    return `
      <div class="calc-factor-grid">${slots}</div>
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
  if (panel === "sifat") {
    const m = mode === "semua" ? pick(["pecahan", "pangkat", "akar"]) : mode;
    if (m === "pecahan")
      return Math.random() < 0.5 ? genCalcCompareFrac() : genCalcAddFrac();
    if (m === "pangkat") return genCalcPower();
    return genCalcRoot();
  }

  if (panel === "operasi") {
    const m =
      mode === "semua" ? pick(["bulat", "pecahan_op", "estimasi"]) : mode;
    if (m === "bulat") return genCalcBulat();
    if (m === "pecahan_op") return genCalcFracOp();
    return genCalcEstimasi();
  }

  if (panel === "faktor") {
    const m = mode === "semua" ? pick(["faktorisasi", "fpb", "kpk"]) : mode;
    if (m === "faktorisasi") return genCalcFaktorisasi();
    if (m === "fpb") return genCalcFpb();
    return genCalcKpk();
  }

  // panel === "rasio"
  const m =
    mode === "semua" ? pick(["skala", "laju", "senilai", "berbalik"]) : mode;
  if (m === "skala") return genCalcSkala();
  if (m === "laju") return genCalcLaju();
  if (m === "senilai") return genCalcSenilai();
  return genCalcBerbalik();
}

// --- Sesi 1 Generators ---
function genCalcCompareFrac() {
  const b = pick([3, 4, 5, 6, 7, 8, 9, 10]);
  const d = pick([3, 4, 5, 6, 8, 9, 10, 12]);
  let a = randInt(1, b - 1);
  let c = randInt(1, d - 1);

  if (Math.random() < 0.18) {
    const f = simplifyFrac(a, b);
    const mult = randInt(2, 3);
    a = f.num;
    const newB = f.den;
    c = f.num * mult;
    const newD = f.den * mult;
    return buildCompareFracObj(a, newB, c, newD);
  }
  return buildCompareFracObj(a, b, c, d);
}

function buildCompareFracObj(a, b, c, d) {
  const left = a * d;
  const right = c * b;
  const ans = left < right ? "<" : left > right ? ">" : "=";
  const ansSymbol = ans === "<" ? "&lt;" : ans === ">" ? "&gt;" : "=";

  return {
    promptHtml: `Pilih tanda perbandingan yang tepat:<div class="calc-expr">$$${fracRawLatex(a, b)} \\quad \\square \\quad ${fracRawLatex(c, d)}$$</div>`,
    input: {
      type: "choice",
      choices: [
        { val: "<", label: "&lt;" },
        { val: "=", label: "=" },
        { val: ">", label: "&gt;" },
      ],
      hint: "Gunakan perkalian silang agar lebih cepat!",
    },
    check(panel, st) {
      if (!st.selectedChoice) {
        return {
          status: "empty",
          message: "Pilih salah satu tanda perbandingan terlebih dahulu.",
        };
      }
      const explain = `Kali silang: \\(${a} \\times ${d} = ${left}\\) dan \\(${c} \\times ${b} = ${right}\\). Jadi jawabannya \\(${fracRawLatex(a, b)} ${ans} ${fracRawLatex(c, d)}\\).`;
      if (st.selectedChoice === ans) {
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      }
      return {
        status: "err",
        message: `<strong>Kurang tepat</strong> (pilihanmu bukan ${ansSymbol}). ${explain}`,
      };
    },
  };
}

function genCalcAddFrac() {
  const b = pick([2, 3, 4, 5, 6, 8]);
  const d = pick([2, 3, 4, 5, 6, 8]);
  const a = randInt(1, b - 1);
  const c = randInt(1, d - 1);
  const rawNum = a * d + c * b;
  const rawDen = b * d;
  const ans = simplifyFrac(rawNum, rawDen);

  return {
    promptHtml: `Hitung penjumlahan pecahan dalam bentuk paling sederhana:<div class="calc-expr">$$${fracRawLatex(a, b)} + ${fracRawLatex(c, d)}$$</div>`,
    input: {
      type: "fraction",
      hint: "Jika hasilnya bilangan bulat, isi penyebut dengan 1.",
    },
    check(panel) {
      const nRaw = parseIndoNumber(
        document.getElementById(`in-${panel}-num`).value,
      );
      const dStr = document.getElementById(`in-${panel}-den`).value.trim();
      const dRaw = dStr === "" && ans.den === 1 ? 1 : parseIndoNumber(dStr);

      if (nRaw === null || dRaw === null || dRaw === 0) {
        return {
          status: "empty",
          message:
            "Isi pembilang dan penyebut dengan angka yang valid (penyebut tidak boleh 0).",
        };
      }
      const explain = `$$${fracRawLatex(a, b)} + ${fracRawLatex(c, d)} = ${fracRawLatex(a * d, rawDen)} + ${fracRawLatex(c * b, rawDen)} = ${fracRawLatex(rawNum, rawDen)} = ${fracLatex(ans.num, ans.den)}$$`;
      const userSimp = simplifyFrac(nRaw, dRaw);

      if (userSimp.num === ans.num && userSimp.den === ans.den) {
        if (Math.round(nRaw) === ans.num && Math.round(dRaw) === ans.den) {
          return {
            status: "ok",
            message: `<strong>Mantap, benar!</strong> ${explain}`,
          };
        }
        return {
          status: "warn",
          message: `<strong>Nilainya sudah benar, tapi belum paling sederhana!</strong> Bentuk paling sederhananya adalah \\(${fracLatex(ans.num, ans.den)}\\). ${explain}`,
        };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> Samakan penyebutnya dulu: ${explain}`,
      };
    },
  };
}

function genCalcPower() {
  const base = pick([2, 3, 5, 7]);
  if (Math.random() < 0.6) {
    const m = randInt(2, 6);
    const n = randInt(2, 5);
    const p = randInt(1, m + n + 1);
    const ansExp = m + n - p;
    return {
      promptHtml: `Sederhanakan ke bentuk \\(${base}^{k}\\). Berapakah nilai pangkat \\(k\\)?<div class="calc-expr">$$\\frac{${base}^{${m}} \\times ${base}^{${n}}}{${base}^{${p}}}$$</div>`,
      input: {
        type: "power",
        base,
        hint: "Isi hanya angka pangkatnya (boleh 0 atau negatif jika hasilnya begitu).",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-exp`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Isi angka pangkat terlebih dahulu.",
          };
        const explain = `$$\\frac{${base}^{${m}} \\times ${base}^{${n}}}{${base}^{${p}}} = \\frac{${base}^{${m + n}}}{${base}^{${p}}} = ${base}^{${m + n}-${p}} = ${base}^{${ansExp}}$$`;
        if (val === ansExp)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> Pangkatnya \\(${ansExp}\\). ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> Pangkat yang benar adalah \\(${ansExp}\\). ${explain}`,
        };
      },
    };
  }

  const m = randInt(2, 4);
  const n = randInt(2, 3);
  const p = randInt(1, m * n - 1);
  const ansExp = m * n - p;
  return {
    promptHtml: `Sederhanakan ke bentuk \\(${base}^{k}\\). Berapakah nilai pangkat \\(k\\)?<div class="calc-expr">$$\\left(${base}^{${m}}\\right)^{${n}} \\div ${base}^{${p}}$$</div>`,
    input: {
      type: "power",
      base,
      hint: "Kalikan pangkat di dalam dan luar kurung dulu, lalu kurangi.",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-exp`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Isi angka pangkat terlebih dahulu.",
        };
      const explain = `$$\\left(${base}^{${m}}\\right)^{${n}} \\div ${base}^{${p}} = ${base}^{${m * n}} \\div ${base}^{${p}} = ${base}^{${ansExp}}$$`;
      if (val === ansExp)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcRoot() {
  const r = pick([2, 3, 5, 6, 7]);
  if (Math.random() < 0.5) {
    const k = randInt(2, 7);
    const n = k * k * r;
    return {
      promptHtml: `Sederhanakan bentuk akar berikut menjadi \\(k\\sqrt{r}\\):<div class="calc-expr">$$\\sqrt{${n}}$$</div>`,
      input: {
        type: "root",
        hint: "Masukkan angka di luar akar (k) dan di dalam akar (r).",
      },
      check(panel) {
        const uk = parseIndoNumber(
          document.getElementById(`in-${panel}-k`).value,
        );
        const ur = parseIndoNumber(
          document.getElementById(`in-${panel}-r`).value,
        );
        if (uk === null || ur === null || uk < 0 || ur < 0) {
          return {
            status: "empty",
            message: "Isi kedua kotak akar dengan bilangan bulat positif.",
          };
        }
        const explain = `$$\\sqrt{${n}} = \\sqrt{${k * k} \\times ${r}} = ${k}\\sqrt{${r}}$$`;
        if (uk === k && ur === r)
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        if (uk * uk * ur === n) {
          return {
            status: "warn",
            message: `<strong>Nilainya sama, tapi belum paling sederhana!</strong> ${explain}`,
          };
        }
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }

  const a = randInt(2, 6);
  const b = randInt(2, 5);
  const isPlus = Math.random() < 0.65 || a === b;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const x = isPlus ? a : big;
  const y = isPlus ? b : small;
  const ansK = isPlus ? x + y : x - y;
  const finalK = ansK === 0 ? 0 : ansK;

  if (finalK === 0) {
    return genCalcRoot(); // Hindari hasil 0√r agar input k√r selalu rapi
  }

  const op = isPlus ? "+" : "-";
  return {
    promptHtml: `Sederhanakan operasi bentuk akar berikut:<div class="calc-expr">$$\\sqrt{${x * x * r}} ${op} \\sqrt{${y * y * r}}$$</div>`,
    input: {
      type: "root",
      hint: "Sederhanakan tiap akar dulu, lalu jumlahkan/kurangkan koefisiennya.",
    },
    check(panel) {
      const uk = parseIndoNumber(
        document.getElementById(`in-${panel}-k`).value,
      );
      const ur = parseIndoNumber(
        document.getElementById(`in-${panel}-r`).value,
      );
      if (uk === null || ur === null || uk < 0 || ur < 0) {
        return {
          status: "empty",
          message: "Isi kedua kotak akar dengan bilangan yang valid.",
        };
      }
      const explain = `$$\\sqrt{${x * x * r}} ${op} \\sqrt{${y * y * r}} = ${x}\\sqrt{${r}} ${op} ${y}\\sqrt{${r}} = ${finalK}\\sqrt{${r}}$$`;
      if (uk === finalK && ur === r)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 2 Generators ---
function genCalcBulat() {
  const tipe = randInt(1, 3);
  if (tipe === 1) {
    const a = randInt(6, 28);
    const b = randInt(2, 8);
    const c = randInt(2, 7);
    const e = randInt(2, 5);
    const q = randInt(2, 8);
    const d = e * q;
    const ans = a - b * c - q;
    return {
      promptHtml: `Hitung hasil operasi campuran berikut:<div class="calc-expr">$$${a} + (-${b}) \\times ${c} - \\frac{${d}}{${e}}$$</div>`,
      input: {
        type: "number",
        prefix: "\\(=\\)",
        placeholder: "angka",
        hint: "Boleh bilangan negatif (tulis tanda - di depan).",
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
        const explain = `Dahulukan kali & bagi: \\(${a} + (${-b * c}) - ${q} = ${a - b * c} - ${q} = ${ans}\\).`;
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
    const a = randInt(4, 15);
    const b = randInt(a + 2, 24);
    const c = randInt(2, 6);
    const d = randInt(4, 18);
    const ans = (a - b) * c + d;
    return {
      promptHtml: `Hitung hasil operasi campuran berikut:<div class="calc-expr">$$(${a} - ${b}) \\times ${c} + ${d}$$</div>`,
      input: { type: "number", prefix: "\\(=\\)", placeholder: "angka" },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan jawaban angka terlebih dahulu.",
          };
        const explain = `Kerjakan kurung dulu: \\((${a - b}) \\times ${c} + ${d} = ${(a - b) * c} + ${d} = ${ans}\\).`;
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

  const c = randInt(2, 6);
  const q = randInt(2, 9);
  const b = c * q;
  const a = randInt(5, 22);
  const d = randInt(2, 5);
  const ans = a + q * d;
  return {
    promptHtml: `Hitung hasil operasi berikut (ingat aturan \\(a - (-b) = a + b\\)):<div class="calc-expr">$$${a} - (-${b}) \\div ${c} \\times ${d}$$</div>`,
    input: { type: "number", prefix: "\\(=\\)", placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan jawaban angka terlebih dahulu.",
        };
      const explain = `$$${a} - (-${q}) \\times ${d} = ${a} - (-${q * d}) = ${a} + ${q * d} = ${ans}$$`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcFracOp() {
  const isDiv = Math.random() < 0.6;
  const b = pick([2, 3, 4, 5, 6, 8]);
  const d = pick([2, 3, 4, 5, 6, 9]);
  const a = randInt(1, b - 1);
  const c = randInt(1, d - 1);

  const rawNum = isDiv ? a * d : a * c;
  const rawDen = isDiv ? b * c : b * d;
  const ans = simplifyFrac(rawNum, rawDen);
  const expr = isDiv
    ? `${fracRawLatex(a, b)} \\div ${fracRawLatex(c, d)}`
    : `${fracRawLatex(a, b)} \\times ${fracRawLatex(c, d)}`;

  return {
    promptHtml: `Hitung hasil dalam bentuk paling sederhana:<div class="calc-expr">$$${expr}$$</div>`,
    input: {
      type: "fraction",
      hint: "Jika hasilnya bilangan bulat, isi penyebut dengan 1.",
    },
    check(panel) {
      const nRaw = parseIndoNumber(
        document.getElementById(`in-${panel}-num`).value,
      );
      const dStr = document.getElementById(`in-${panel}-den`).value.trim();
      const dRaw = dStr === "" && ans.den === 1 ? 1 : parseIndoNumber(dStr);
      if (nRaw === null || dRaw === null || dRaw === 0) {
        return {
          status: "empty",
          message:
            "Isi pembilang dan penyebut yang valid (penyebut tidak boleh 0).",
        };
      }
      const explain = isDiv
        ? `$$${fracRawLatex(a, b)} \\div ${fracRawLatex(c, d)} = ${fracRawLatex(a, b)} \\times ${fracRawLatex(d, c)} = ${fracRawLatex(rawNum, rawDen)} = ${fracLatex(ans.num, ans.den)}$$`
        : `$$${fracRawLatex(a, b)} \\times ${fracRawLatex(c, d)} = ${fracRawLatex(rawNum, rawDen)} = ${fracLatex(ans.num, ans.den)}$$`;

      const userSimp = simplifyFrac(nRaw, dRaw);
      if (userSimp.num === ans.num && userSimp.den === ans.den) {
        if (Math.round(nRaw) === ans.num && Math.round(dRaw) === ans.den) {
          return {
            status: "ok",
            message: `<strong>Benar!</strong> ${explain}`,
          };
        }
        return {
          status: "warn",
          message: `<strong>Nilainya benar, tapi sederhanakan lagi ya!</strong> ${explain}`,
        };
      }
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcEstimasi() {
  if (Math.random() < 0.65) {
    let a = randInt(12, 98);
    let b = randInt(11, 89);
    if (a % 10 === 0) a += 2;
    if (b % 10 === 0) b += 3;
    const ra = roundTo(a, 10);
    const rb = roundTo(b, 10);
    const ans = ra * rb;
    return {
      promptHtml: `Taksir hasil perkalian berikut ke <strong>puluhan terdekat</strong>:<div class="calc-expr">$$${a} \\times ${b} \\approx \\; ?$$</div>`,
      input: {
        type: "number",
        prefix: "\\(\\approx\\)",
        placeholder: "taksiran",
      },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan hasil taksiran terlebih dahulu.",
          };
        const explain = `Bulatkan ke puluhan terdekat: \\(${a} \\approx ${ra}\\) dan \\(${b} \\approx ${rb}\\), sehingga \\(${ra} \\times ${rb} = ${fmtID(ans)}\\).`;
        if (val === ans)
          return {
            status: "ok",
            message: `<strong>Tepat!</strong> ${explain}`,
          };
        return {
          status: "err",
          message: `<strong>Belum tepat.</strong> ${explain}`,
        };
      },
    };
  }

  let a = randInt(210, 890);
  let b = randInt(120, 480);
  if (a % 100 === 0) a += 35;
  if (b % 100 === 0) b += 25;
  const ra = roundTo(a, 100);
  const rb = roundTo(b, 100);
  const ans = ra + rb;
  return {
    promptHtml: `Taksir hasil penjumlahan berikut ke <strong>ratusan terdekat</strong>:<div class="calc-expr">$$${a} + ${b} \\approx \\; ?$$</div>`,
    input: {
      type: "number",
      prefix: "\\(\\approx\\)",
      placeholder: "taksiran",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan hasil taksiran terlebih dahulu.",
        };
      const explain = `Bulatkan ke ratusan terdekat: \\(${a} \\approx ${ra}\\) dan \\(${b} \\approx ${rb}\\), sehingga \\(${ra} + ${rb} = ${fmtID(ans)}\\).`;
      if (val === ans)
        return { status: "ok", message: `<strong>Tepat!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 3 Generators ---
function genCalcFaktorisasi() {
  let e2 = randInt(1, 4);
  let e3 = randInt(1, 3);
  let e5 = Math.random() < 0.55 ? randInt(1, 2) : 0;
  let e7 = Math.random() < 0.25 ? 1 : 0;
  let n = Math.pow(2, e2) * Math.pow(3, e3) * Math.pow(5, e5) * Math.pow(7, e7);

  while (n > 360 || n < 12) {
    e2 = randInt(1, 3);
    e3 = randInt(0, 2);
    e5 = randInt(1, 2);
    e7 = 0;
    n = Math.pow(2, e2) * Math.pow(3, e3) * Math.pow(5, e5);
  }

  const primes = e7 > 0 ? [2, 3, 5, 7] : [2, 3, 5];
  const expected = factorMap(n);
  const fakt = primeFactorize(n);

  return {
    promptHtml: `Tentukan pangkat faktorisasi prima dari bilangan:<div class="calc-expr">$$${n}$$</div>`,
    input: {
      type: "factors",
      primes,
      hint: "Kosongkan atau isi 0 jika bilangan prima tersebut tidak membagi angkanya.",
    },
    check(panel) {
      let adaIsi = false;
      const userMap = {};
      for (const p of primes) {
        const raw = document.getElementById(`in-${panel}-p${p}`).value.trim();
        if (raw !== "") adaIsi = true;
        const val = raw === "" ? 0 : parseIndoNumber(raw);
        if (val === null || val < 0 || !Number.isInteger(val)) {
          return {
            status: "empty",
            message: "Isi setiap pangkat dengan bilangan cacah (0, 1, 2, ...).",
          };
        }
        userMap[p] = val;
      }
      if (!adaIsi)
        return {
          status: "empty",
          message: "Isi minimal satu kotak pangkat terlebih dahulu.",
        };

      const semuaCocok = primes.every((p) => userMap[p] === (expected[p] || 0));
      const explain = `$$${n} = ${factorLatex(fakt)}$$`;
      if (semuaCocok)
        return {
          status: "ok",
          message: `<strong>Benar!</strong> Faktorisasi primanya tepat: ${explain}`,
        };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> Hasil yang benar: ${explain}`,
      };
    },
  };
}

function genCalcFpb() {
  const g = pick([4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20]);
  let u = randInt(2, 7);
  let v = randInt(2, 7);
  let guard = 0;
  while (
    (u === v || gcd(u, v) !== 1 || g * u > 150 || g * v > 150) &&
    guard < 30
  ) {
    u = randInt(2, 6);
    v = randInt(2, 6);
    guard++;
  }
  const a = g * u;
  const b = g * v;
  const ans = gcd(a, b);
  const fA = factorLatex(primeFactorize(a));
  const fB = factorLatex(primeFactorize(b));
  const fG = factorLatex(primeFactorize(ans));

  return {
    promptHtml: `Tentukan <strong>FPB</strong> dari kedua bilangan berikut:<div class="calc-expr">$$${a} \\quad\\text{dan}\\quad ${b}$$</div>`,
    input: { type: "number", prefix: "FPB \\(=\\)", placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai FPB terlebih dahulu.",
        };
      const explain = `\\(${a} = ${fA}\\) dan \\(${b} = ${fB}\\). Ambil faktor sama berpangkat terkecil: \\(\\text{FPB} = ${fG} = ${ans}\\).`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcKpk() {
  const pairs = [
    [6, 8],
    [6, 9],
    [8, 12],
    [9, 12],
    [10, 12],
    [10, 15],
    [12, 15],
    [12, 16],
    [12, 18],
    [14, 21],
    [15, 20],
    [18, 24],
    [16, 20],
    [8, 10],
    [6, 10],
    [15, 18],
    [12, 20],
    [9, 15],
  ];
  const [a, b] = pick(pairs);
  const ans = lcm(a, b);
  const fA = factorLatex(primeFactorize(a));
  const fB = factorLatex(primeFactorize(b));
  const fL = factorLatex(primeFactorize(ans));

  return {
    promptHtml: `Tentukan <strong>KPK</strong> dari kedua bilangan berikut:<div class="calc-expr">$$${a} \\quad\\text{dan}\\quad ${b}$$</div>`,
    input: { type: "number", prefix: "KPK \\(=\\)", placeholder: "angka" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan nilai KPK terlebih dahulu.",
        };
      const explain = `\\(${a} = ${fA}\\) dan \\(${b} = ${fB}\\). Ambil semua faktor (pangkat terbesar jika sama): \\(\\text{KPK} = ${fL} = ${ans}\\).`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// --- Sesi 4 Generators ---
function genCalcSkala() {
  if (Math.random() < 0.6) {
    const s = pick([100000, 200000, 250000, 500000, 1000000, 1500000]);
    const stepJp = s === 250000 || s === 1500000 ? 2 : 1;
    const jp = stepJp * randInt(2, 8);
    const ansKm = (jp * s) / 100000;
    return {
      promptHtml: `Pada peta berskala \\(1 : ${fmtID(s)}\\), jarak dua kota adalah \\(${jp}\\text{ cm}\\). Berapa jarak sebenarnya dalam <strong>km</strong>?`,
      input: { type: "number", placeholder: "jarak", suffix: "km" },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return {
            status: "empty",
            message: "Masukkan jarak sebenarnya dalam km.",
          };
        const cm = jp * s;
        const explain = `$$\\text{JS} = ${jp} \\times ${fmtID(s)} = ${fmtID(cm)}\\text{ cm} = \\frac{${fmtID(cm)}}{100.000} = ${ansKm}\\text{ km}$$`;
        if (Math.abs(val - ansKm) < 1e-6)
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

  const s = pick([100000, 200000, 250000, 500000]);
  const ansCm = randInt(3, 14);
  const jsKm = (ansCm * s) / 100000;
  return {
    promptHtml: `Jarak sebenarnya dua kota adalah \\(${fmtNumLatex(jsKm)}\\text{ km}\\). Jika skala peta \\(1 : ${fmtID(s)}\\), berapa jaraknya pada peta (<strong>cm</strong>)?`,
    input: { type: "number", placeholder: "jarak", suffix: "cm" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return { status: "empty", message: "Masukkan jarak peta dalam cm." };
      const cm = Math.round(jsKm * 100000);
      const explain = `$$\\text{JP} = \\frac{${fmtID(cm)}\\text{ cm}}{${fmtID(s)}} = ${ansCm}\\text{ cm}$$`;
      if (Math.abs(val - ansCm) < 1e-6)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcLaju() {
  if (Math.random() < 0.55) {
    const v = pick([40, 45, 50, 55, 60, 65, 70, 75, 80, 90]);
    const t = randInt(2, 6);
    const d = v * t;
    return {
      promptHtml: `Sebuah mobil menempuh jarak \\(${d}\\text{ km}\\) dalam waktu \\(${t}\\text{ jam}\\). Berapa kecepatan rata-ratanya?`,
      input: { type: "number", placeholder: "laju", suffix: "km/jam" },
      check(panel) {
        const val = parseIndoNumber(
          document.getElementById(`in-${panel}-val`).value,
        );
        if (val === null)
          return { status: "empty", message: "Masukkan kecepatan rata-rata." };
        const explain = `$$\\text{Laju} = \\frac{${d}}{${t}} = ${v}\\text{ km/jam}$$`;
        if (val === v)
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

  const rate = randInt(6, 24);
  const t = randInt(3, 12);
  const vol = rate * t;
  return {
    promptHtml: `Sebuah keran mengalirkan \\(${vol}\\text{ liter}\\) air dalam waktu \\(${t}\\text{ menit}\\). Berapa debit (laju aliran) airnya?`,
    input: { type: "number", placeholder: "debit", suffix: "liter/menit" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return { status: "empty", message: "Masukkan laju aliran air." };
      const explain = `$$\\text{Debit} = \\frac{${vol}}{${t}} = ${rate}\\text{ liter/menit}$$`;
      if (val === rate)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcSenilai() {
  const unitPrice = pick([2500, 3000, 4000, 5000, 6000, 7500, 8000, 10000]);
  const a1 = randInt(2, 6);
  let a2 = randInt(4, 11);
  while (a2 === a1) a2 = randInt(4, 11);
  const b1 = unitPrice * a1;
  const ans = unitPrice * a2;

  return {
    promptHtml: `Harga \\(${a1}\\) buku tulis adalah <strong>${fmtRp(b1)}</strong>. Berapakah harga \\(${a2}\\) buku tulis yang sama?`,
    input: {
      type: "number",
      prefix: "Rp",
      placeholder: "harga",
      hint: "Contoh: 25000 atau 25.000",
    },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan harga total terlebih dahulu.",
        };
      const explain = `Harga 1 buku = \\(\\frac{${fmtID(b1)}}{${a1}} = ${fmtID(unitPrice)}\\), maka \\(${a2}\\) buku = \\(${a2} \\times ${fmtID(unitPrice)} = \\) <strong>${fmtRp(ans)}</strong>.`;
      if (val === ans)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

function genCalcBerbalik() {
  const total = pick([36, 48, 60, 72, 80, 90, 96, 120]);
  const divs = [];
  for (let i = 3; i <= 24; i++) {
    if (total % i === 0 && total / i >= 2) divs.push(i);
  }
  const p1 = pick(divs);
  const others = divs.filter((d) => d !== p1);
  const p2 = pick(others);
  const d1 = total / p1;
  const d2 = total / p2;

  return {
    promptHtml: `Suatu proyek dapat diselesaikan oleh <strong>${p1} pekerja</strong> dalam <strong>${d1} hari</strong>. Jika dikerjakan <strong>${p2} pekerja</strong>, berapa hari proyek selesai?`,
    input: { type: "number", placeholder: "hari", suffix: "hari" },
    check(panel) {
      const val = parseIndoNumber(
        document.getElementById(`in-${panel}-val`).value,
      );
      if (val === null)
        return {
          status: "empty",
          message: "Masukkan jumlah hari terlebih dahulu.",
        };
      const explain = `Perbandingan berbalik nilai: \\(${p1} \\times ${d1} = ${p2} \\times h \\implies h = \\frac{${total}}{${p2}} = ${d2}\\text{ hari}\\).`;
      if (val === d2)
        return { status: "ok", message: `<strong>Benar!</strong> ${explain}` };
      return {
        status: "err",
        message: `<strong>Belum tepat.</strong> ${explain}`,
      };
    },
  };
}

// =======================================================
// ALAT BANTU BEBAS: URAIKAN FAKTOR PRIMA (SESI 3)
// =======================================================
function pasangEventMiniFaktor() {
  const btn = document.getElementById("faktor-custom-btn");
  const inp = document.getElementById("faktor-custom-num");
  btn.addEventListener("click", jalankanPenguraiFaktor);
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      jalankanPenguraiFaktor();
    }
  });
}

function jalankanPenguraiFaktor() {
  const inp = document.getElementById("faktor-custom-num");
  const out = document.getElementById("faktor-custom-out");
  const n = Number(inp.value);

  out.classList.remove("err");
  if (!Number.isInteger(n) || n < 2 || n > 999) {
    out.classList.add("err");
    out.textContent = "Masukkan bilangan bulat asli antara 2 sampai 999.";
    return;
  }

  const factors = primeFactorize(n);
  if (factors.length === 1 && factors[0].e === 1) {
    out.innerHTML = `<strong>${n} adalah bilangan prima!</strong> Faktorisasi primanya tetap \\(${n}\\).`;
    renderMath(out);
    return;
  }

  // Susun langkah pembagian berurutan
  const steps = [];
  let rem = n;
  factors.forEach(({ p, e }) => {
    for (let i = 0; i < e; i++) {
      const next = rem / p;
      steps.push(`${rem} \\div ${p} = ${next}`);
      rem = next;
    }
  });

  out.innerHTML =
    `<strong>Hasil:</strong> \\(${n} = ${factorLatex(factors)}\\)<br />` +
    `<small>Langkah: \\(${steps.join(" \\;\\rightarrow\\; ")}\\)</small>`;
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
  tampilkanToast("Paket 20 soal baru sudah siap!", "success");
}

function buatPaketKuis() {
  const cepat = [
    qCepat1Urutan(),
    qCepat2Pangkat(),
    qCepat3NolNegatif(),
    qCepat4Akar(),
    qCepat5Bulat(),
    qCepat6PecahanOp(),
    qCepat7Estimasi(),
    qCepat8Faktorisasi(),
    qCepat9FpbKpk(),
    qCepat10RasioProporsi(),
  ];

  const cerita = [
    qCerita11Suhu(),
    qCerita12SisaPecahan(),
    qCerita13BakteriPangkat(),
    qCerita14SkorUjian(),
    qCerita15EstimasiBelanja(),
    qCerita16BingkisanFpb(),
    qCerita17JadwalKpk(),
    qCerita18RasioBagi(),
    qCerita19SkalaLaju(),
    qCerita20BerbalikNilai(),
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
function qCepat1Urutan() {
  const pool = [
    { v: -7, l: "-7" },
    { v: -5, l: "-5" },
    { v: -3, l: "-3" },
    { v: -1, l: "-1" },
    { v: 0, l: "0" },
    { v: 2, l: "2" },
    { v: 4, l: "4" },
    { v: 6, l: "6" },
    { v: 0.5, l: "\\frac{1}{2}" },
    { v: 0.25, l: "\\frac{1}{4}" },
    { v: -0.5, l: "-\\frac{1}{2}" },
  ];
  const chosen = shuffle(pool).slice(0, 3);
  const asc = chosen.slice().sort((a, b) => a.v - b.v);
  const keyOf = (arr) => arr.map((x) => x.v).join("|");
  const latexOf = (arr) => `\\(${arr.map((x) => x.l).join(",\\; ")}\\)`;

  const desc = asc.slice().reverse();
  const swap1 = [asc[1], asc[0], asc[2]];
  const swap2 = [asc[0], asc[2], asc[1]];
  const swap3 = [asc[2], asc[0], asc[1]];

  const mcq = buildMcq(
    { key: keyOf(asc), latex: latexOf(asc) },
    [
      { key: keyOf(desc), latex: latexOf(desc) },
      { key: keyOf(swap1), latex: latexOf(swap1) },
      { key: keyOf(swap2), latex: latexOf(swap2) },
      { key: keyOf(swap3), latex: latexOf(swap3) },
    ],
    () => {
      const sh = shuffle(asc);
      return { key: keyOf(sh), latex: latexOf(sh) };
    },
  );

  return {
    topic: "Sifat & Bentuk",
    stem: `Urutan bilangan \\(${chosen.map((x) => x.l).join(",\\; ")}\\) dari yang <strong>terkecil ke terbesar</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `Di garis bilangan, bilangan negatif berada di kiri dan nilainya lebih kecil: \\(${asc.map((x) => x.l).join(" < ")}\\).`,
  };
}

function qCepat2Pangkat() {
  const b = pick([2, 3, 5, 7]);
  const m = randInt(2, 6);
  const n = randInt(2, 5);
  const p = randInt(1, m + n - 1);
  const k = m + n - p;

  const mcq = buildMcq(
    { key: `${k}`, latex: `\\(${b}^{${k}}\\)` },
    [
      { key: `${k + 1}`, latex: `\\(${b}^{${k + 1}}\\)` },
      { key: `${k + 2}`, latex: `\\(${b}^{${k + 2}}\\)` },
      { key: `${m + n + p}`, latex: `\\(${b}^{${m + n + p}}\\)` },
      {
        key: `${Math.max(1, k - 1)}`,
        latex: `\\(${b}^{${Math.max(1, k - 1)}}\\)`,
      },
    ],
    (g) => ({ key: `${k + g + 2}`, latex: `\\(${b}^{${k + g + 2}}\\)` }),
  );

  return {
    topic: "Sifat & Bentuk",
    stem: "Bentuk sederhana dari operasi bilangan berpangkat berikut adalah...",
    expr: `\\frac{${b}^{${m}} \\times ${b}^{${n}}}{${b}^{${p}}}`,
    ...mcq,
    explanation: `\\(\\frac{${b}^{${m}+${n}}}{${b}^{${p}}} = \\frac{${b}^{${m + n}}}{${b}^{${p}}} = ${b}^{${m + n}-${p}} = ${b}^{${k}}\\).`,
  };
}

function qCepat3NolNegatif() {
  const a = randInt(2, 9);
  const b = pick([2, 3, 4, 5]);
  const k = pick([1, 2]);
  const den = Math.pow(b, k);
  const num = den + 1;

  const mcq = buildMcq(
    { key: `${num}/${den}`, latex: `\\(${fracLatex(num, den)}\\)` },
    [
      { key: `1/${den}`, latex: `\\(${fracLatex(1, den)}\\)` },
      { key: `${den - 1}/${den}`, latex: `\\(${fracLatex(den - 1, den)}\\)` },
      { key: `${den + 2}/${den}`, latex: `\\(${fracLatex(den + 2, den)}\\)` },
      { key: `${num}/${b}`, latex: `\\(${fracLatex(num, b)}\\)` },
    ],
    (g) => ({
      key: `${num + g}/${den}`,
      latex: `\\(${fracLatex(num + g, den)}\\)`,
    }),
  );

  return {
    topic: "Sifat & Bentuk",
    stem: "Nilai dari operasi pangkat nol dan negatif berikut adalah...",
    expr: `${a}^0 + ${b}^{-${k}}`,
    ...mcq,
    explanation: `\\(${a}^0 = 1\\) dan \\(${b}^{-${k}} = \\frac{1}{${den}}\\). Jadi \\(1 + \\frac{1}{${den}} = \\frac{${den}}{${den}} + \\frac{1}{${den}} = ${fracLatex(num, den)}\\).`,
  };
}

function qCepat4Akar() {
  const r = pick([2, 3, 5, 6, 7]);
  const a = randInt(2, 5);
  let b = randInt(2, 5);
  while (b === a) b = randInt(2, 5);
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const isPlus = Math.random() < 0.65;
  const k = isPlus ? big + small : big - small;
  const op = isPlus ? "+" : "-";

  const mcq = buildMcq(
    { key: `${k}`, latex: `\\(${rootLatex(k, r)}\\)` },
    [
      { key: `${k + 1}`, latex: `\\(${rootLatex(k + 1, r)}\\)` },
      { key: `${k + 2}`, latex: `\\(${rootLatex(k + 2, r)}\\)` },
      {
        key: `${isPlus ? big - small : big + small}`,
        latex: `\\(${rootLatex(isPlus ? big - small : big + small, r)}\\)`,
      },
      {
        key: `raw`,
        latex: `\\(\\sqrt{${big * big * r + (isPlus ? 1 : -1) * small * small * r}}\\)`,
      },
    ],
    (g) => ({ key: `${k + g + 2}`, latex: `\\(${rootLatex(k + g + 2, r)}\\)` }),
  );

  return {
    topic: "Sifat & Bentuk",
    stem: "Hasil penyederhanaan bentuk akar berikut adalah...",
    expr: `\\sqrt{${big * big * r}} ${op} \\sqrt{${small * small * r}}`,
    ...mcq,
    explanation: `\\(\\sqrt{${big * big * r}} = ${big}\\sqrt{${r}}\\) dan \\(\\sqrt{${small * small * r}} = ${small}\\sqrt{${r}}\\), maka \\(${big}\\sqrt{${r}} ${op} ${small}\\sqrt{${r}} = ${k}\\sqrt{${r}}\\).`,
  };
}

function qCepat5Bulat() {
  const e = randInt(2, 5);
  const q = randInt(2, 7);
  const d = e * q;
  const b = randInt(2, 7);
  const c = randInt(2, 6);
  const a = randInt(8, 26);
  const ans = a - b * c - q;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}\\)` },
    [
      { key: `${ans + 2 * q}`, latex: `\\(${ans + 2 * q}\\)` },
      { key: `${(a - b) * c - q}`, latex: `\\(${(a - b) * c - q}\\)` },
      { key: `${a + b * c - q}`, latex: `\\(${a + b * c - q}\\)` },
      { key: `${ans - 3}`, latex: `\\(${ans - 3}\\)` },
    ],
    (g) => ({ key: `${ans + g * 2 + 1}`, latex: `\\(${ans + g * 2 + 1}\\)` }),
  );

  return {
    topic: "Operasi & Estimasi",
    stem: "Hasil dari operasi hitung campuran berikut adalah...",
    expr: `${a} + (-${b}) \\times ${c} - \\frac{${d}}{${e}}`,
    ...mcq,
    explanation: `Kerjakan kali & bagi lebih dulu: \\(${a} + (${-b * c}) - ${q} = ${ans}\\).`,
  };
}

function qCepat6PecahanOp() {
  const isDiv = Math.random() < 0.5;
  const b = pick([2, 3, 4, 5, 6]);
  const d = pick([2, 3, 4, 5, 6]);
  const a = randInt(1, b - 1);
  const c = randInt(1, d - 1);

  const rawN = isDiv ? a * d : a * d + c * b;
  const rawD = isDiv ? b * c : b * d;
  const ans = simplifyFrac(rawN, rawD);
  const key = `${ans.num}/${ans.den}`;
  const opLatex = isDiv ? "\\div" : "+";

  const mcq = buildMcq(
    { key, latex: `\\(${fracLatex(ans.num, ans.den)}\\)` },
    [
      (() => {
        const f = simplifyFrac(a + c, b + d);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
      (() => {
        const f = simplifyFrac(ans.num + 1, ans.den);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
      (() => {
        const f = simplifyFrac(a * c, b * d);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
      (() => {
        const f = simplifyFrac(ans.num, ans.den + 1);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
    ],
    (g) => {
      const f = simplifyFrac(ans.num + g + 1, ans.den);
      return {
        key: `${f.num}/${f.den}`,
        latex: `\\(${fracLatex(f.num, f.den)}\\)`,
      };
    },
  );

  return {
    topic: "Operasi & Estimasi",
    stem: "Hasil operasi pecahan dalam bentuk paling sederhana adalah...",
    expr: `${fracRawLatex(a, b)} ${opLatex} ${fracRawLatex(c, d)}`,
    ...mcq,
    explanation: isDiv
      ? `Balik pembagi lalu kalikan: \\(${fracRawLatex(a, b)} \\times ${fracRawLatex(d, c)} = ${fracRawLatex(rawN, rawD)} = ${fracLatex(ans.num, ans.den)}\\).`
      : `Samakan penyebut menjadi \\(${rawD}\\): \\(${fracRawLatex(a * d, rawD)} + ${fracRawLatex(c * b, rawD)} = ${fracRawLatex(rawN, rawD)} = ${fracLatex(ans.num, ans.den)}\\).`,
  };
}

function qCepat7Estimasi() {
  let a = randInt(18, 88);
  let b = randInt(12, 78);
  if (a % 10 === 0) a += 4;
  if (b % 10 === 0) b += 2;
  const ra = roundTo(a, 10);
  const rb = roundTo(b, 10);
  const ans = ra * rb;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${fmtID(ans)}\\)` },
    [
      { key: `${(ra + 10) * rb}`, latex: `\\(${fmtID((ra + 10) * rb)}\\)` },
      {
        key: `${Math.max(100, (ra - 10) * rb)}`,
        latex: `\\(${fmtID(Math.max(100, (ra - 10) * rb))}\\)`,
      },
      { key: `${ra * (rb + 10)}`, latex: `\\(${fmtID(ra * (rb + 10))}\\)` },
      {
        key: `${Math.max(100, ra * (rb - 10))}`,
        latex: `\\(${fmtID(Math.max(100, ra * (rb - 10)))}\\)`,
      },
    ],
    (g) => ({
      key: `${ans + g * 100}`,
      latex: `\\(${fmtID(ans + g * 100)}\\)`,
    }),
  );

  return {
    topic: "Operasi & Estimasi",
    stem: `Hasil taksiran terbaik ke <strong>puluhan terdekat</strong> dari \\(${a} \\times ${b}\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(${a} \\approx ${ra}\\) dan \\(${b} \\approx ${rb}\\), maka \\(${ra} \\times ${rb} = ${fmtID(ans)}\\).`,
  };
}

function qCepat8Faktorisasi() {
  const pool = [
    [2, 2, 1, 0],
    [3, 1, 1, 0],
    [2, 1, 2, 0],
    [3, 2, 0, 0],
    [2, 2, 0, 1],
    [1, 2, 1, 0],
    [3, 2, 1, 0],
    [4, 1, 1, 0],
    [2, 1, 1, 1],
    [1, 1, 2, 0],
    [2, 3, 0, 0],
    [4, 2, 0, 0],
  ];
  const [e2, e3, e5, e7] = pick(pool);
  const n =
    Math.pow(2, e2) * Math.pow(3, e3) * Math.pow(5, e5) * Math.pow(7, e7);
  const fakt = primeFactorize(n);
  const key = fakt.map((x) => `${x.p}^${x.e}`).join("*");

  const makeVariant = (arr) => {
    const fl = arr.map(([p, e]) => ({ p, e })).filter((x) => x.e > 0);
    return {
      key: fl.map((x) => `${x.p}^${x.e}`).join("*"),
      latex: `\\(${factorLatex(fl)}\\)`,
    };
  };

  const mcq = buildMcq(
    { key, latex: `\\(${factorLatex(fakt)}\\)` },
    [
      makeVariant([
        [2, e2 + 1],
        [3, Math.max(0, e3 - 1)],
        [5, e5],
        [7, e7],
      ]),
      makeVariant([
        [2, Math.max(1, e2 - 1)],
        [3, e3 + 1],
        [5, e5],
        [7, e7],
      ]),
      makeVariant([
        [2, e2],
        [3, e3],
        [5, e5 + 1],
        [7, Math.max(0, e7 - 1)],
      ]),
      makeVariant([
        [2, e2 + 1],
        [3, e3],
        [5, e5],
        [7, e7],
      ]),
    ],
    (g) =>
      makeVariant([
        [2, e2 + g],
        [3, e3 + 1],
        [5, e5],
        [7, e7],
      ]),
  );

  return {
    topic: "Faktorisasi Prima",
    stem: `Faktorisasi prima dari bilangan <strong>${n}</strong> adalah...`,
    expr: null,
    ...mcq,
    explanation: `Dengan pohon faktor dibagi bilangan prima terkecil, diperoleh \\(${n} = ${factorLatex(fakt)}\\).`,
  };
}

function qCepat9FpbKpk() {
  const pairs = [
    [12, 18],
    [12, 20],
    [16, 24],
    [18, 24],
    [15, 25],
    [14, 21],
    [20, 30],
    [18, 30],
    [24, 36],
    [12, 16],
  ];
  const [a, b] = pick(pairs);
  const askFpb = Math.random() < 0.5;
  const valFpb = gcd(a, b);
  const valKpk = lcm(a, b);
  const ans = askFpb ? valFpb : valKpk;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}\\)` },
    [
      {
        key: `${askFpb ? valKpk : valFpb}`,
        latex: `\\(${askFpb ? valKpk : valFpb}\\)`,
      },
      { key: `${ans * 2}`, latex: `\\(${ans * 2}\\)` },
      {
        key: `${Math.max(2, Math.round(ans / 2))}`,
        latex: `\\(${Math.max(2, Math.round(ans / 2))}\\)`,
      },
      { key: `${ans + gcd(a, b)}`, latex: `\\(${ans + gcd(a, b)}\\)` },
    ],
    (g) => ({ key: `${ans + g * 3}`, latex: `\\(${ans + g * 3}\\)` }),
  );

  const label = askFpb ? "FPB" : "KPK";
  return {
    topic: "Faktorisasi Prima",
    stem: `Nilai <strong>${label}</strong> dari \\(${a}\\) dan \\(${b}\\) adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(${a} = ${factorLatex(primeFactorize(a))}\\) dan \\(${b} = ${factorLatex(primeFactorize(b))}\\). Jadi \\(\\text{${label}} = ${ans}\\).`,
  };
}

function qCepat10RasioProporsi() {
  if (Math.random() < 0.5) {
    const p = randInt(2, 5);
    let q = randInt(3, 7);
    while (gcd(p, q) !== 1) q = randInt(3, 7);
    const k = randInt(2, 6);
    const a = p * k;
    const b = q * k;

    const mcq = buildMcq(
      { key: `${p}:${q}`, latex: `\\(${p} : ${q}\\)` },
      [
        { key: `${q}:${p}`, latex: `\\(${q} : ${p}\\)` },
        { key: `${p * 2}:${q}`, latex: `\\(${p * 2} : ${q}\\)` },
        { key: `${p}:${q + 1}`, latex: `\\(${p} : ${q + 1}\\)` },
        { key: `${p + 1}:${q + 1}`, latex: `\\(${p + 1} : ${q + 1}\\)` },
      ],
      (g) => ({
        key: `${p + g}:${q + g + 1}`,
        latex: `\\(${p + g} : ${q + g + 1}\\)`,
      }),
    );

    return {
      topic: "Rasio & Banding",
      stem: `Bentuk paling sederhana dari rasio \\(${a} : ${b}\\) adalah...`,
      expr: null,
      ...mcq,
      explanation: `Bagi kedua bilangan dengan FPB-nya yaitu \\(${k}\\): \\(${a}\\div${k} : ${b}\\div${k} = ${p} : ${q}\\).`,
    };
  }

  const p = randInt(2, 6);
  let q = randInt(2, 7);
  while (gcd(p, q) !== 1) q = randInt(2, 7);
  const m = randInt(2, 6);
  const ans = p * m;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}\\)` },
    [
      { key: `${q * m}`, latex: `\\(${q * m}\\)` },
      { key: `${ans + p}`, latex: `\\(${ans + p}\\)` },
      {
        key: `${Math.max(1, ans - m)}`,
        latex: `\\(${Math.max(1, ans - m)}\\)`,
      },
      { key: `${p + q * m}`, latex: `\\(${p + q * m}\\)` },
    ],
    (g) => ({ key: `${ans + g * 2}`, latex: `\\(${ans + g * 2}\\)` }),
  );

  return {
    topic: "Rasio & Banding",
    stem: "Nilai \\(x\\) yang memenuhi proporsi berikut adalah...",
    expr: `\\frac{x}{${q * m}} = \\frac{${p}}{${q}}`,
    ...mcq,
    explanation: `\\(x = \\frac{${p}}{${q}} \\times ${q * m} = ${p} \\times ${m} = ${ans}\\).`,
  };
}

// --- 10 Generator Soal Cerita (Bagian B) ---
function qCerita11Suhu() {
  const a = randInt(3, 12);
  const b = randInt(5, 16);
  const c = randInt(4, 14);
  const ans = -a + b - c;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `\\(${ans}^\\circ\\text{C}\\)` },
    [
      { key: `${a + b - c}`, latex: `\\(${a + b - c}^\\circ\\text{C}\\)` },
      { key: `${-a - b + c}`, latex: `\\(${-a - b + c}^\\circ\\text{C}\\)` },
      { key: `${-a + b + c}`, latex: `\\(${-a + b + c}^\\circ\\text{C}\\)` },
      { key: `${ans - 2}`, latex: `\\(${ans - 2}^\\circ\\text{C}\\)` },
    ],
    (g) => ({
      key: `${ans + g * 3}`,
      latex: `\\(${ans + g * 3}^\\circ\\text{C}\\)`,
    }),
  );

  return {
    topic: "Sifat & Bentuk",
    stem: `Suhu sebuah ruang pendingin mula-mula \\(-${a}^\\circ\\text{C}\\). Saat pintu dibuka, suhu naik \\(${b}^\\circ\\text{C}\\), lalu setelah ditutup kembali suhu turun \\(${c}^\\circ\\text{C}\\). Suhu ruang pendingin sekarang adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(-${a} + ${b} - ${c} = ${-a + b} - ${c} = ${ans}^\\circ\\text{C}\\).`,
  };
}

function qCerita12SisaPecahan() {
  const pairs = [
    [
      [1, 4],
      [1, 3],
    ],
    [
      [1, 5],
      [1, 2],
    ],
    [
      [1, 4],
      [2, 5],
    ],
    [
      [1, 3],
      [1, 2],
    ],
    [
      [1, 6],
      [1, 3],
    ],
    [
      [1, 3],
      [2, 5],
    ],
    [
      [1, 8],
      [1, 2],
    ],
    [
      [1, 4],
      [1, 6],
    ],
    [
      [3, 10],
      [1, 4],
    ],
  ];
  const [[a, b], [c, d]] = pick(pairs);
  const used = simplifyFrac(a * d + c * b, b * d);
  const rem = simplifyFrac(used.den - used.num, used.den);
  const konteks = pick([
    { benda: "sebidang tanah", act1: "ditanami padi", act2: "dibuat kolam" },
    { benda: "uang tabungan Rina", act1: "dibeli buku", act2: "ditabung lagi" },
    {
      benda: "sebuah kue besar",
      act1: "diberikan ke kakak",
      act2: "diberikan ke adik",
    },
  ]);

  const mcq = buildMcq(
    {
      key: `${rem.num}/${rem.den}`,
      latex: `\\(${fracLatex(rem.num, rem.den)}\\)`,
    },
    [
      {
        key: `${used.num}/${used.den}`,
        latex: `\\(${fracLatex(used.num, used.den)}\\)`,
      },
      (() => {
        const f = simplifyFrac(rem.num + 1, rem.den);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
      (() => {
        const f = simplifyFrac(Math.max(1, rem.num - 1), rem.den);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
      (() => {
        const f = simplifyFrac(rem.num, rem.den + 1);
        return {
          key: `${f.num}/${f.den}`,
          latex: `\\(${fracLatex(f.num, f.den)}\\)`,
        };
      })(),
    ],
    (g) => {
      const f = simplifyFrac(rem.num + g + 1, rem.den + 2);
      return {
        key: `${f.num}/${f.den}`,
        latex: `\\(${fracLatex(f.num, f.den)}\\)`,
      };
    },
  );

  return {
    topic: "Sifat & Bentuk",
    stem: `Dari ${konteks.benda}, sebanyak \\(${fracRawLatex(a, b)}\\) bagian ${konteks.act1} dan \\(${fracRawLatex(c, d)}\\) bagian ${konteks.act2}. Bagian yang masih tersisa adalah...`,
    expr: null,
    ...mcq,
    explanation: `Total terpakai: \\(${fracRawLatex(a, b)} + ${fracRawLatex(c, d)} = ${fracLatex(used.num, used.den)}\\). Sisanya: \\(1 - ${fracLatex(used.num, used.den)} = ${fracLatex(rem.num, rem.den)}\\).`,
  };
}

function qCerita13BakteriPangkat() {
  const n0 = pick([2, 3, 4, 5, 10]);
  const t = pick([15, 20, 30]);
  const k = pick([3, 4, 5]);
  const totalT = t * k;
  const ans = n0 * Math.pow(2, k);

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${fmtID(ans)} bakteri` },
    [
      {
        key: `${n0 * Math.pow(2, k - 1)}`,
        latex: `${fmtID(n0 * Math.pow(2, k - 1))} bakteri`,
      },
      {
        key: `${n0 * Math.pow(2, k + 1)}`,
        latex: `${fmtID(n0 * Math.pow(2, k + 1))} bakteri`,
      },
      { key: `${n0 * 2 * k}`, latex: `${fmtID(n0 * 2 * k)} bakteri` },
      { key: `${ans + n0}`, latex: `${fmtID(ans + n0)} bakteri` },
    ],
    (g) => ({
      key: `${ans + g * 10}`,
      latex: `${fmtID(ans + g * 10)} bakteri`,
    }),
  );

  return {
    topic: "Sifat & Bentuk",
    stem: `Satu jenis bakteri membelah diri menjadi 2 setiap \\(${t}\\) menit. Jika mula-mula ada \\(${n0}\\) bakteri, banyak bakteri setelah \\(${totalT}\\) menit adalah...`,
    expr: null,
    ...mcq,
    explanation: `Banyak pembelahan \\(= ${totalT} \\div ${t} = ${k}\\) kali. Total bakteri \\(= ${n0} \\times 2^{${k}} = ${n0} \\times ${Math.pow(2, k)} = ${fmtID(ans)}\\).`,
  };
}

function qCerita14SkorUjian() {
  const totalSoal = pick([40, 50]);
  const benar = randInt(Math.round(totalSoal * 0.55), totalSoal - 8);
  const salah = randInt(3, totalSoal - benar - 2);
  const kosong = totalSoal - benar - salah;
  const poinBenar = 4;
  const penaltiSalah = pick([1, 2]);
  const ans = benar * poinBenar - salah * penaltiSalah;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans}` },
    [
      { key: `${benar * poinBenar}`, latex: `${benar * poinBenar}` },
      { key: `${ans - kosong}`, latex: `${ans - kosong}` },
      {
        key: `${ans + salah * penaltiSalah - 2}`,
        latex: `${ans + salah * penaltiSalah - 2}`,
      },
      { key: `${ans - 4}`, latex: `${ans - 4}` },
    ],
    (g) => ({ key: `${ans + g * 5}`, latex: `${ans + g * 5}` }),
  );

  return {
    topic: "Operasi & Estimasi",
    stem: `Pada lomba matematika berisi \\(${totalSoal}\\) soal, jawaban benar diberi skor \\(+${poinBenar}\\), salah \\(-${penaltiSalah}\\), dan kosong \\(0\\). Jika Budi menjawab benar \\(${benar}\\) soal dan tidak menjawab \\(${kosong}\\) soal, skor Budi adalah...`,
    expr: null,
    ...mcq,
    explanation: `Salah \\(= ${totalSoal} - ${benar} - ${kosong} = ${salah}\\) soal. Skor \\(= (${benar}\\times${poinBenar}) + (${salah}\\times(-${penaltiSalah})) + 0 = ${benar * poinBenar} - ${salah * penaltiSalah} = ${ans}\\).`,
  };
}

function qCerita15EstimasiBelanja() {
  const p1 = pick([9900, 14800, 19800, 24900, 29700]);
  const p2 = pick([4900, 7800, 11900, 15200, 10100]);
  const k1 = randInt(2, 4);
  const k2 = randInt(2, 4);
  const rp1 = roundTo(p1, 1000);
  const rp2 = roundTo(p2, 1000);
  const ans = k1 * rp1 + k2 * rp2;

  const mcq = buildMcq(
    { key: `${ans}`, latex: fmtRp(ans) },
    [
      { key: `${ans + 5000}`, latex: fmtRp(ans + 5000) },
      { key: `${ans - 5000}`, latex: fmtRp(Math.max(5000, ans - 5000)) },
      { key: `${ans + 10000}`, latex: fmtRp(ans + 10000) },
      { key: `${ans - 2000}`, latex: fmtRp(Math.max(2000, ans - 2000)) },
    ],
    (g) => ({ key: `${ans + g * 3000}`, latex: fmtRp(ans + g * 3000) }),
  );

  return {
    topic: "Operasi & Estimasi",
    stem: `Dina membeli \\(${k1}\\) buku seharga ${fmtRp(p1)}/buah dan \\(${k2}\\) pulpen seharga ${fmtRp(p2)}/buah. Dengan membulatkan harga satuan ke <strong>ribuan terdekat</strong>, taksiran total belanjanya adalah...`,
    expr: null,
    ...mcq,
    explanation: `${fmtRp(p1)} \\(\\approx\\) ${fmtRp(rp1)} dan ${fmtRp(p2)} \\(\\approx\\) ${fmtRp(rp2)}. Total taksiran \\(= (${k1}\\times${fmtID(rp1)}) + (${k2}\\times${fmtID(rp2)}) = ${fmtID(ans)}\\) (${fmtRp(ans)}).`,
  };
}

function qCerita16BingkisanFpb() {
  const g = pick([6, 8, 9, 10, 12, 15, 16, 18]);
  let u = randInt(2, 6);
  let v = randInt(2, 6);
  let guard = 0;
  while ((u === v || gcd(u, v) !== 1) && guard < 25) {
    u = randInt(2, 6);
    v = randInt(2, 6);
    guard++;
  }
  const buku = g * u;
  const pensil = g * v;
  const askPaket = Math.random() < 0.6;
  const ans = askPaket ? g : u;

  const mcq = buildMcq(
    { key: `${ans}`, latex: askPaket ? `${ans} bingkisan` : `${ans} buku` },
    askPaket
      ? [
          {
            key: `${Math.round(g / 2)}`,
            latex: `${Math.max(2, Math.round(g / 2))} bingkisan`,
          },
          { key: `${g + 2}`, latex: `${g + 2} bingkisan` },
          { key: `${g + 4}`, latex: `${g + 4} bingkisan` },
          { key: `${u + v}`, latex: `${u + v} bingkisan` },
        ]
      : [
          { key: `${v}`, latex: `${v} buku` },
          { key: `${g}`, latex: `${g} buku` },
          { key: `${u + 1}`, latex: `${u + 1} buku` },
          { key: `${u + 2}`, latex: `${u + 2} buku` },
        ],
    (k) => ({
      key: `${ans + k * 2}`,
      latex: askPaket ? `${ans + k * 2} bingkisan` : `${ans + k * 2} buku`,
    }),
  );

  const tanya = askPaket
    ? "Jumlah bingkisan terbanyak yang dapat dibuat adalah..."
    : "Banyak buku tulis dalam setiap bingkisan adalah...";

  return {
    topic: "Faktorisasi Prima",
    stem: `Panitia menyiapkan \\(${buku}\\) buku tulis dan \\(${pensil}\\) pensil untuk dibagikan ke dalam bingkisan dengan isi tiap jenis sama banyak. ${tanya}`,
    expr: null,
    ...mcq,
    explanation: `Cari \\(\\text{FPB}(${buku}, ${pensil}) = ${g}\\), sehingga terbentuk maksimal \\(${g}\\) bingkisan. Tiap bingkisan berisi \\(${buku}\\div${g} = ${u}\\) buku dan \\(${pensil}\\div${g} = ${v}\\) pensil.`,
  };
}

function qCerita17JadwalKpk() {
  const pairs = [
    [6, 8],
    [6, 9],
    [8, 12],
    [10, 12],
    [12, 15],
    [12, 18],
    [15, 20],
    [8, 10],
    [9, 12],
    [10, 15],
  ];
  const [a, b] = pick(pairs);
  const kpk = lcm(a, b);
  const startH = randInt(7, 14);
  const startM = pick([0, 10, 15, 20, 30]);
  const formatTime = (totalMin) => {
    const h = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
  };
  const startTotal = startH * 60 + startM;
  const ansStr = formatTime(startTotal + kpk);

  const mcq = buildMcq(
    { key: `${kpk}`, latex: `Pukul ${ansStr}` },
    [
      {
        key: `${kpk + 12}`,
        latex: `Pukul ${formatTime(startTotal + kpk + 12)}`,
      },
      { key: `${kpk + 6}`, latex: `Pukul ${formatTime(startTotal + kpk + 6)}` },
      { key: `${a + b}`, latex: `Pukul ${formatTime(startTotal + a + b)}` },
      {
        key: `${Math.max(4, kpk - 10)}`,
        latex: `Pukul ${formatTime(startTotal + Math.max(4, kpk - 10))}`,
      },
    ],
    (g) => ({
      key: `${kpk + g * 15}`,
      latex: `Pukul ${formatTime(startTotal + kpk + g * 15)}`,
    }),
  );

  return {
    topic: "Faktorisasi Prima",
    stem: `Lampu A menyala setiap \\(${a}\\) menit dan Lampu B setiap \\(${b}\\) menit. Keduanya menyala bersama pada pukul <strong>${formatTime(startTotal)}</strong>. Pada pukul berapa keduanya menyala bersama lagi?`,
    expr: null,
    ...mcq,
    explanation: `Cari \\(\\text{KPK}(${a}, ${b}) = ${kpk}\\) menit. Tambahkan ke waktu awal: ${formatTime(startTotal)} \\(+ ${kpk}\\) menit \\(=\\) <strong>${ansStr}</strong>.`,
  };
}

function qCerita18RasioBagi() {
  const r1 = randInt(2, 5);
  let r2 = randInt(3, 7);
  while (r1 === r2 || gcd(r1, r2) !== 1) r2 = randInt(3, 7);
  const unit = pick([5, 6, 8, 10, 12]);
  const total = (r1 + r2) * unit;
  const bigR = Math.max(r1, r2);
  const smallR = Math.min(r1, r2);
  const ans = bigR * unit;

  const mcq = buildMcq(
    { key: `${ans}`, latex: `${ans} kelereng` },
    [
      { key: `${smallR * unit}`, latex: `${smallR * unit} kelereng` },
      {
        key: `${(bigR - smallR) * unit}`,
        latex: `${(bigR - smallR) * unit} kelereng`,
      },
      { key: `${ans + unit}`, latex: `${ans + unit} kelereng` },
      {
        key: `${Math.max(5, ans - unit)}`,
        latex: `${Math.max(5, ans - unit)} kelereng`,
      },
    ],
    (g) => ({ key: `${ans + g * 4}`, latex: `${ans + g * 4} kelereng` }),
  );

  return {
    topic: "Rasio & Banding",
    stem: `Perbandingan kelereng Andi dan Budi adalah \\(${r1} : ${r2}\\). Jika jumlah seluruh kelereng mereka \\(${total}\\) butir, banyak kelereng yang lebih banyak adalah...`,
    expr: null,
    ...mcq,
    explanation: `Total rasio \\(= ${r1} + ${r2} = ${r1 + r2}\\). Bagian terbesar \\(= \\frac{${bigR}}{${r1 + r2}} \\times ${total} = ${bigR} \\times ${unit} = ${ans}\\) kelereng.`,
  };
}

function qCerita19SkalaLaju() {
  if (Math.random() < 0.55) {
    const s = pick([100000, 200000, 250000, 500000, 1000000]);
    const jp = s === 250000 ? pick([4, 6, 8, 10]) : randInt(3, 9);
    const ansKm = (jp * s) / 100000;

    const mcq = buildMcq(
      { key: `${ansKm}`, latex: `${fmtNumLatex(ansKm)} km` },
      [
        { key: `${ansKm * 10}`, latex: `${fmtNumLatex(ansKm * 10)} km` },
        { key: `${ansKm / 10}`, latex: `${fmtNumLatex(ansKm / 10)} km` },
        { key: `${ansKm + 5}`, latex: `${fmtNumLatex(ansKm + 5)} km` },
        { key: `${ansKm + 10}`, latex: `${fmtNumLatex(ansKm + 10)} km` },
      ],
      (g) => ({ key: `${ansKm + g * 4}`, latex: `${ansKm + g * 4} km` }),
    );

    return {
      topic: "Rasio & Banding",
      stem: `Jarak kota P dan Q pada peta berskala \\(1 : ${fmtID(s)}\\) adalah \\(${jp}\\text{ cm}\\). Jarak sebenarnya kedua kota tersebut adalah...`,
      expr: null,
      ...mcq,
      explanation: `\\(\\text{JS} = ${jp} \\times ${fmtID(s)} = ${fmtID(jp * s)}\\text{ cm} = ${ansKm}\\text{ km}\\).`,
    };
  }

  const v = pick([40, 50, 60, 70, 80]);
  const t = randInt(2, 5);
  const d = v * t;
  const mcq = buildMcq(
    { key: `${t}`, latex: `${t} jam` },
    [
      { key: `${t + 1}`, latex: `${t + 1} jam` },
      { key: `${Math.max(1, t - 1)}`, latex: `${Math.max(1, t - 1)} jam` },
      { key: `${t + 2}`, latex: `${t + 2} jam` },
      { key: `${t + 3}`, latex: `${t + 3} jam` },
    ],
    (g) => ({ key: `${t + g + 3}`, latex: `${t + g + 3} jam` }),
  );

  return {
    topic: "Rasio & Banding",
    stem: `Sebuah bus melaju dengan kecepatan rata-rata \\(${v}\\text{ km/jam}\\) untuk menempuh jarak \\(${d}\\text{ km}\\). Lama perjalanan bus tersebut adalah...`,
    expr: null,
    ...mcq,
    explanation: `\\(\\text{Waktu} = \\frac{\\text{Jarak}}{\\text{Kecepatan}} = \\frac{${d}}{${v}} = ${t}\\text{ jam}\\).`,
  };
}

function qCerita20BerbalikNilai() {
  const W = pick([36, 48, 60, 72, 80, 90, 96, 120]);
  const divs = [];
  for (let i = 3; i <= 24; i++) {
    if (W % i === 0 && W / i >= 2) divs.push(i);
  }
  const p1 = pick(divs);
  const p2 = pick(divs.filter((x) => x !== p1));
  const d1 = W / p1;
  const d2 = W / p2;

  const isPakan = Math.random() < 0.45;
  const stem = isPakan
    ? `Persediaan pakan di sebuah peternakan cukup untuk \\(${p1}\\) ekor kambing selama \\(${d1}\\) hari. Jika banyak kambing menjadi \\(${p2}\\) ekor, persediaan pakan akan habis dalam...`
    : `Pembangunan sebuah jembatan dapat diselesaikan oleh \\(${p1}\\) pekerja dalam \\(${d1}\\) hari. Jika dikerjakan oleh \\(${p2}\\) pekerja, jembatan akan selesai dalam...`;

  const mcq = buildMcq(
    { key: `${d2}`, latex: `${d2} hari` },
    [
      {
        key: `${Math.round((p2 / p1) * d1)}`,
        latex: `${Math.round((p2 / p1) * d1)} hari`,
      },
      { key: `${d2 + 2}`, latex: `${d2 + 2} hari` },
      { key: `${Math.max(1, d2 - 2)}`, latex: `${Math.max(1, d2 - 2)} hari` },
      { key: `${d2 + 4}`, latex: `${d2 + 4} hari` },
    ],
    (g) => ({ key: `${d2 + g * 3}`, latex: `${d2 + g * 3} hari` }),
  );

  return {
    topic: "Rasio & Banding",
    stem,
    expr: null,
    ...mcq,
    explanation: `Berbalik nilai: \\(${p1} \\times ${d1} = ${p2} \\times h \\implies h = \\frac{${W}}{${p2}} = ${d2}\\text{ hari}\\).`,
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
      ? "Konsep Bilangan Sudah Kamu Kuasai!"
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

  // Kirim skor ke Google Apps Script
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
      materi: "bilangan",
      skor,
      benar: totalBenar,
      cepat: cepatBenar,
      cerita: ceritaBenar,
    });
    if (res && res.ok) {
      syncNote.textContent =
        "Nilai berhasil dikirim & tercatat di Google Sheets!";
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
