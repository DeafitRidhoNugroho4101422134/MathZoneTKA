// =======================================================
// MATHZONE - LATIHAN SOAL TKA (Generator Angka Dinamis)
// 4 Domain x 7 Soal = 28 Template (PG, PGK MCMA, Benar/Salah)
// =======================================================

const DOMAIN_META = {
  bilangan: { label: "Bilangan" },
  aljabar: { label: "Aljabar" },
  geometri: { label: "Geometri dan Pengukuran" },
  peluang: { label: "Data dan Peluang" },
};

// =======================================================
// HELPER MATEMATIKA, FORMAT & PENGACAKAN
// =======================================================
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

function fmtInt(n) {
  const neg = n < 0 ? "-" : "";
  return (
    neg +
    Math.abs(Math.round(n))
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}

function fmtDec(n, maxDec = 2) {
  const rounded = Number(Number(n).toFixed(maxDec));
  const neg = rounded < 0 ? "-" : "";
  const [intPart, decPart] = Math.abs(rounded).toString().split(".");
  const intFmt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decPart ? `${neg}${intFmt},${decPart}` : `${neg}${intFmt}`;
}

function fmtDecTex(n, maxDec = 2) {
  return fmtDec(n, maxDec).replace(",", "{,}");
}

function fmtRp(n) {
  return `Rp${fmtInt(n)},00`;
}

function fracTex(num, den) {
  if (den === 0) return "0";
  const sign = num * den < 0 ? "-" : "";
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return `${sign}${n}`;
  return `${sign}\\frac{${n}}{${d}}`;
}

function fmtLinear(a, b, variable = "x") {
  let lead = "";
  if (a === 1) lead = variable;
  else if (a === -1) lead = `-${variable}`;
  else lead = `${a}${variable}`;
  if (b === 0) return lead;
  return b > 0 ? `${lead} + ${b}` : `${lead} - ${Math.abs(b)}`;
}

function fmtEqLine(m, c) {
  return `y = ${fmtLinear(m, c, "x")}`;
}

function primeFactorTex(n) {
  let rem = n;
  const parts = [];
  for (let d = 2; d * d <= rem; d++) {
    let cnt = 0;
    while (rem % d === 0) {
      rem /= d;
      cnt += 1;
    }
    if (cnt === 1) parts.push(`${d}`);
    else if (cnt > 1) parts.push(`${d}^${cnt}`);
  }
  if (rem > 1) parts.push(`${rem}`);
  return parts.join(" \\times ");
}

function buildNumChoices(correctVal, rawCandidates, formatFn, opts = {}) {
  const { sortAsc = true, allowNeg = false, step = 1, maxFallback = 40 } = opts;
  const used = new Set([correctVal.toFixed(4)]);
  const vals = [correctVal];

  for (const c of rawCandidates) {
    if (vals.length >= 4) break;
    if (!Number.isFinite(c)) continue;
    if (!allowNeg && c <= 0) continue;
    const key = c.toFixed(4);
    if (used.has(key)) continue;
    used.add(key);
    vals.push(c);
  }

  let k = 1;
  while (vals.length < 4 && k <= maxFallback) {
    for (const cand of [correctVal + k * step, correctVal - k * step]) {
      if (vals.length >= 4) break;
      if (!allowNeg && cand <= 0) continue;
      const key = cand.toFixed(4);
      if (!used.has(key)) {
        used.add(key);
        vals.push(cand);
      }
    }
    k += 1;
  }

  const finalVals = sortAsc ? vals.sort((a, b) => a - b) : shuffle(vals);
  const answer = finalVals.findIndex((v) => Math.abs(v - correctVal) < 1e-9);
  return { options: finalVals.map(formatFn), answer };
}

function buildMcma(items) {
  const list = shuffle(items);
  const answer = [];
  list.forEach((it, idx) => {
    if (it.isTrue) answer.push(idx);
  });
  return { options: list.map((it) => it.text), answer };
}

function ensureMixedBool(bools) {
  const out = [...bools];
  if (out.every(Boolean)) out[randInt(0, out.length - 1)] = false;
  if (out.every((v) => !v)) out[randInt(0, out.length - 1)] = true;
  return out;
}

function pickTrueMask4() {
  const count = pick([2, 3]);
  const arr = [0, 1, 2, 3];
  const chosen = new Set(shuffle(arr).slice(0, count));
  return arr.map((i) => chosen.has(i));
}

function pieSlicePath(cx, cy, r, startDeg, endDeg) {
  const rad1 = ((startDeg - 90) * Math.PI) / 180;
  const rad2 = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  const x2 = cx + r * Math.cos(rad2);
  const y2 = cy + r * Math.sin(rad2);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
}

// =======================================================
// GENERATOR 28 SOAL (4 DOMAIN x 7 SOAL)
// =======================================================
const GENERATORS = {
  // -----------------------------------------------------
  // 1. BILANGAN (7 GENERATOR)
  // -----------------------------------------------------
  bilangan: [
    // B1: Operasi Bilangan Bulat (Suhu Freezer)
    () => {
      const t0 = randInt(-24, -10);
      const halfHours = pick([2, 3, 4, 5, 6]);
      const durMin = halfHours * 30;
      const validIv = [10, 15, 20, 30].filter(
        (iv) => durMin % iv === 0 && durMin / iv >= 3 && durMin / iv <= 12,
      );
      const iv = pick(validIv);
      const steps = durMin / iv;
      const rise = randInt(2, 4);
      const drop = randInt(3, 9);
      const totalRise = steps * rise;
      const ans = t0 + totalRise - drop;
      const durTex =
        halfHours % 2 === 0
          ? `${halfHours / 2}`
          : `${Math.floor(halfHours / 2)}\\frac{1}{2}`;

      const pg = buildNumChoices(
        ans,
        [
          t0 + totalRise + drop,
          t0 + rise - drop,
          ans + 4,
          ans - 4,
          ans + 2,
          ans - 2,
        ],
        (v) => `$${v}^\\circ\\text{C}$`,
        { allowNeg: true, step: 2 },
      );

      return {
        id: "B1",
        type: "pg",
        topic: "Operasi Bilangan Bulat & Pecahan",
        prompt: `Suhu di dalam sebuah <em>freezer</em> mula-mula $${t0}^\\circ\\text{C}$. Ketika listrik padam selama $${durTex}$ jam, suhu naik $${rise}^\\circ\\text{C}$ setiap ${iv} menit. Saat listrik kembali menyala, suhu langsung turun sebesar $${drop}^\\circ\\text{C}$. Suhu akhir di dalam <em>freezer</em> tersebut adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p><strong>Langkah 1:</strong> Ubah lama padam ke menit: $${durTex}\\text{ jam} = ${durMin}\\text{ menit}$.</p>` +
          `<p><strong>Langkah 2:</strong> Banyak kenaikan suhu $= \\frac{${durMin}}{${iv}} = ${steps}$ kali $\\rightarrow$ naik $${steps} \\times ${rise}^\\circ\\text{C} = ${totalRise}^\\circ\\text{C}$.</p>` +
          `<p><strong>Langkah 3:</strong> Suhu akhir $= ${t0} + ${totalRise} - ${drop} = ${ans}^\\circ\\text{C}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // B2: Pecahan & Persen (Alokasi Gaji)
    () => {
      const nama = pick([
        "Pak Budi",
        "Bu Sari",
        "Pak Hendra",
        "Bu Dewi",
        "Kak Dimas",
      ]);
      const cfg = pick([
        [2, 5, 25, 1, 6],
        [1, 3, 25, 1, 4],
        [2, 5, 20, 1, 4],
        [3, 8, 25, 1, 4],
        [1, 4, 30, 1, 5],
        [1, 3, 20, 1, 5],
        [1, 2, 15, 1, 5],
        [2, 5, 15, 1, 4],
        [3, 10, 25, 1, 4],
        [1, 4, 35, 1, 5],
      ]);
      const [n1, d1, pct2, n3, d3] = cfg;
      const salary = 600000 * pick([6, 7, 8, 9, 10, 11, 12, 14, 15]);
      const v1 = (salary * n1) / d1;
      const v2 = (salary * pct2) / 100;
      const v3 = (salary * n3) / d3;
      const ans = salary - (v1 + v2 + v3);

      const pg = buildNumChoices(
        ans,
        [
          ans - 100000,
          ans + 100000,
          ans - 200000,
          ans + 200000,
          ans + 150000,
          ans - 150000,
        ],
        (v) => fmtRp(v),
        { allowNeg: false, step: 100000 },
      );

      return {
        id: "B2",
        type: "pg",
        topic: "Pecahan & Persen",
        prompt: `${nama} menerima gaji bulanan sebesar ${fmtRp(salary)}. Sebanyak $\\frac{${n1}}{${d1}}$ bagian dipakai untuk kebutuhan rumah tangga, $${pct2}\\%$ untuk biaya sekolah anak, dan $\\frac{${n3}}{${d3}}$ bagian ditabung. Sisanya disisihkan untuk dana darurat. Besar uang dana darurat ${nama} adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Rumah tangga: $\\frac{${n1}}{${d1}} \\times ${fmtInt(salary)} = \\text{${fmtRp(v1)}}$.</p>` +
          `<p>Biaya sekolah: $${pct2}\\% \\times ${fmtInt(salary)} = \\text{${fmtRp(v2)}}$.</p>` +
          `<p>Tabungan: $\\frac{${n3}}{${d3}} \\times ${fmtInt(salary)} = \\text{${fmtRp(v3)}}$.</p>` +
          `<p>Dana darurat $= ${fmtInt(salary)} - (${fmtInt(v1)} + ${fmtInt(v2)} + ${fmtInt(v3)}) = \\text{${fmtRp(ans)}}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // B3: Bilangan Berpangkat (Eksponen)
    () => {
      const presets = [
        { p: 2, q: 3, A: 8, eA: 3, B: 27, eB: 3, C: 9, eC: 2, D: 2 },
        { p: 2, q: 3, A: 16, eA: 4, B: 27, eB: 3, C: 9, eC: 2, D: 2 },
        { p: 2, q: 5, A: 8, eA: 3, B: 125, eB: 3, C: 25, eC: 2, D: 2 },
        { p: 2, q: 5, A: 16, eA: 4, B: 125, eB: 3, C: 25, eC: 2, D: 2 },
        { p: 3, q: 2, A: 27, eA: 3, B: 8, eB: 3, C: 4, eC: 2, D: 3 },
      ];
      let chosen = null;
      let a = 1,
        b = 1,
        d = 1,
        ans = 8;
      for (let tries = 0; tries < 30; tries++) {
        const pr = pick(presets);
        const aCand = pr.eA === 4 ? pick([1, 3]) : pick([1, 2]);
        const bCand = pick([1, 2]);
        const dCand = pick([1, 2]);
        const val = Math.pow(pr.p, aCand + dCand) * Math.pow(pr.q, bCand - 1);
        if (val >= 4 && val <= 96) {
          chosen = pr;
          a = aCand;
          b = bCand;
          d = dCand;
          ans = val;
          break;
        }
      }
      if (!chosen) {
        chosen = presets[0];
        a = 2;
        b = 1;
        d = 1;
        ans = 8;
      }

      const pA = Math.pow(chosen.p, a);
      const qB = Math.pow(chosen.q, b);
      const pD = Math.pow(chosen.p, d);
      const numProd = pA * qB;
      const wrongSignP =
        Math.pow(chosen.p, Math.max(0, a - d)) * Math.pow(chosen.q, b - 1);
      const wrongAddQ = Math.pow(chosen.p, a + d) * Math.pow(chosen.q, b + 1);

      const pg = buildNumChoices(
        ans,
        [
          ans / 2,
          ans * 2,
          wrongSignP,
          wrongAddQ,
          ans + chosen.p,
          ans + chosen.q,
        ].filter((v) => Number.isInteger(v) && v >= 2),
        (v) => `$${v}$`,
        { allowNeg: false, step: 2 },
      );

      return {
        id: "B3",
        type: "pg",
        topic: "Bilangan Berpangkat (Eksponen)",
        prompt: `Nilai dari bentuk pangkat berikut adalah ... $$\\frac{${chosen.A}^{\\frac{${a}}{${chosen.eA}}} \\times ${chosen.B}^{\\frac{${b}}{${chosen.eB}}}}{${chosen.C}^{\\frac{1}{${chosen.eC}}} \\times ${chosen.D}^{-${d}}}$$`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Ubah setiap basis ke bentuk bilangan berpangkat:</p>` +
          `<p>$$\\frac{(${chosen.p}^${chosen.eA})^{\\frac{${a}}{${chosen.eA}}} \\times (${chosen.q}^${chosen.eB})^{\\frac{${b}}{${chosen.eB}}}}{(${chosen.q}^${chosen.eC})^{\\frac{1}{${chosen.eC}}} \\times ${chosen.D}^{-${d}}} = \\frac{${pA} \\times ${qB}}{${chosen.q} \\times \\frac{1}{${pD}}} = \\frac{${numProd}}{\\frac{${chosen.q}}{${pD}}} = ${numProd} \\times \\frac{${pD}}{${chosen.q}} = ${ans}$$</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // B4: Perbandingan Berbalik Nilai (Proyek Jalan)
    () => {
      const valid = [];
      for (const tStop of [2, 3, 4, 5, 6]) {
        for (const remDays of [6, 8, 9, 10, 12, 15]) {
          for (const extra of [3, 4, 5, 6, 8, 9, 10]) {
            if ((remDays * extra) % tStop !== 0) continue;
            const W = (remDays * extra) / tStop;
            if (W >= 8 && W <= 28) valid.push({ tStop, remDays, extra, W });
          }
        }
      }
      const cfg = pick(valid);
      const tDone = randInt(4, 14);
      const T = tDone + cfg.tStop + cfg.remDays;
      const totalWork = T * cfg.W;
      const doneWork = tDone * cfg.W;
      const remWork = totalWork - doneWork;
      const reqW = cfg.W + cfg.extra;

      const pg = buildNumChoices(
        cfg.extra,
        [
          reqW,
          cfg.extra + 3,
          cfg.extra + 5,
          cfg.extra - 2,
          cfg.extra + 2,
          cfg.W,
        ],
        (v) => `${v} orang`,
        { allowNeg: false, step: 2 },
      );

      return {
        id: "B4",
        type: "pg",
        topic: "Perbandingan Berbalik Nilai",
        prompt: `Sebuah proyek perbaikan jalan direncanakan selesai dalam ${T} hari oleh ${cfg.W} pekerja. Setelah bekerja selama ${tDone} hari, proyek terhenti ${cfg.tStop} hari karena hujan lebat. Agar proyek tetap selesai tepat waktu sesuai rencana awal, <strong>banyak pekerja tambahan</strong> yang diperlukan adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Total beban kerja $= ${T} \\times ${cfg.W} = ${totalWork}$ hari-orang.</p>` +
          `<p>Sudah selesai $= ${tDone} \\times ${cfg.W} = ${doneWork}$ hari-orang $\\rightarrow$ sisa beban $= ${remWork}$ hari-orang.</p>` +
          `<p>Sisa waktu $= ${T} - ${tDone} - ${cfg.tStop} = ${cfg.remDays}$ hari.</p>` +
          `<p>Pekerja dibutuhkan $= \\frac{${remWork}}{${cfg.remDays}} = ${reqW}$ orang $\\rightarrow$ tambahan $= ${reqW} - ${cfg.W} = ${cfg.extra}$ orang.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // B5: MCMA Faktorisasi Prima, FPB & KPK
    () => {
      const fpb = pick([12, 16, 18, 20, 24, 30, 36]);
      const [m1, m2, m3] = pick([
        [2, 3, 5],
        [2, 3, 7],
        [3, 4, 5],
        [2, 5, 7],
        [3, 5, 7],
      ]);
      const A = fpb * m1,
        B = fpb * m2,
        C = fpb * m3;
      const totItem = m1 + m2 + m3;
      const [l1, l2] = pick([
        [6, 8],
        [8, 12],
        [9, 12],
        [10, 15],
        [12, 16],
        [12, 18],
        [14, 21],
      ]);
      const kpk = lcm(l1, l2);
      const hh = pick([18, 19, 20]);
      const fmtClock = (sec) => {
        const mm = Math.floor(sec / 60);
        const ss = sec % 60;
        return `${hh}.${String(mm).padStart(2, "0")}.${String(ss).padStart(2, "0")}`;
      };
      const mask = pickTrueMask4();
      const wrongFpb = fpb % 4 === 0 ? fpb / 2 : fpb * 2;
      const wrongKpkSec = kpk + l1;

      const mcma = buildMcma([
        {
          isTrue: mask[0],
          text: `Banyak keluarga terbanyak yang menerima paket adalah ${mask[0] ? fpb : wrongFpb} keluarga.`,
        },
        {
          isTrue: mask[1],
          text: `Setiap keluarga menerima ${mask[1] ? `${m1} paket beras dan ${m2} botol minyak` : `${m2} paket beras dan ${m1} botol minyak`}.`,
        },
        {
          isTrue: mask[2],
          text: `Total seluruh barang yang diterima setiap keluarga adalah ${mask[2] ? totItem : totItem + 2} buah.`,
        },
        {
          isTrue: mask[3],
          text: `Kedua lampu posko menyala bersamaan kembali pada pukul ${fmtClock(mask[3] ? kpk : wrongKpkSec)}.`,
        },
      ]);

      return {
        id: "B5",
        type: "mcma",
        topic: "Faktorisasi Prima, FPB & KPK",
        prompt: `Panitia bakti sosial menyiapkan <strong>${A} paket beras</strong>, <strong>${B} botol minyak</strong>, dan <strong>${C} bungkus mi instan</strong> untuk dibagi rata ke sebanyak-banyaknya keluarga dengan isi tiap paket sama. Sementara itu, lampu posko A menyala setiap ${l1} detik dan lampu posko B setiap ${l2} detik, lalu menyala bersamaan pukul ${hh}.00.00. Pilih <strong>semua pernyataan yang benar</strong>!`,
        options: mcma.options,
        answer: mcma.answer,
        explanation:
          `<p><strong>FPB (${A}, ${B}, ${C}):</strong> $${A} = ${primeFactorTex(A)}$, $${B} = ${primeFactorTex(B)}$, $${C} = ${primeFactorTex(C)}$ $\\implies \\text{FPB} = ${fpb}$ keluarga.</p>` +
          `<p>Isi per keluarga: beras $= ${A}/${fpb} = ${m1}$, minyak $= ${B}/${fpb} = ${m2}$, mi instan $= ${C}/${fpb} = ${m3}$ (total $= ${totItem}$ buah).</p>` +
          `<p><strong>KPK (${l1}, ${l2}):</strong> $${l1} = ${primeFactorTex(l1)}$, $${l2} = ${primeFactorTex(l2)}$ $\\implies \\text{KPK} = ${kpk}$ detik, sehingga menyala bersama lagi pukul <strong>${fmtClock(kpk)}</strong>.</p>`,
      };
    },

    // B6: BS Diskon Bertingkat
    () => {
      const harga = pick([
        120000, 150000, 160000, 180000, 200000, 240000, 250000, 300000, 320000,
        400000, 500000,
      ]);
      const [d1, d2] = pick([
        [20, 10],
        [20, 15],
        [25, 10],
        [25, 20],
        [30, 10],
        [30, 20],
        [40, 10],
        [50, 10],
        [40, 20],
      ]);
      const pot1 = (harga * d1) / 100;
      const sisa1 = harga - pot1;
      const pot2 = (sisa1 * d2) / 100;
      const akhir = sisa1 - pot2;
      const totPot = pot1 + pot2;
      const totPct = (totPot / harga) * 100;
      const naiveAkhir = (harga * (100 - d1 - d2)) / 100;
      const naivePot2 = (harga * d2) / 100;

      const flags = ensureMixedBool([
        Math.random() < 0.35,
        Math.random() < 0.55,
        Math.random() < 0.55,
      ]);

      return {
        id: "B6",
        type: "bs",
        topic: "Aritmetika Sosial (Diskon Bertingkat)",
        prompt: `Sebuah toko menjual paket buku seharga ${fmtRp(harga)} dengan promo <strong>&ldquo;Diskon ${d1}% + ${d2}%&rdquo;</strong> (dipotong ${d1}% dahulu, lalu sisanya dipotong lagi ${d2}%). Tentukan <strong>Benar</strong> atau <strong>Salah</strong> untuk setiap pernyataan berikut:`,
        statements: [
          `Total diskon yang diterima pembeli sama dengan ${flags[0] ? fmtDec(totPct, 1) : d1 + d2}% dari harga awal.`,
          `Harga akhir yang harus dibayar pembeli adalah ${fmtRp(flags[1] ? akhir : naiveAkhir)}.`,
          `Besar potongan harga pada diskon tahap kedua adalah ${fmtRp(flags[2] ? pot2 : naivePot2)}.`,
        ],
        answer: flags,
        explanation:
          `<p>Diskon tahap 1 (${d1}%): $${d1}\\% \\times ${fmtInt(harga)} = \\text{${fmtRp(pot1)}}$ (sisa ${fmtRp(sisa1)}).</p>` +
          `<p>Diskon tahap 2 (${d2}% dari sisa): $${d2}\\% \\times ${fmtInt(sisa1)} = \\text{${fmtRp(pot2)}}$.</p>` +
          `<p>Harga akhir $= ${fmtInt(sisa1)} - ${fmtInt(pot2)} = \\text{${fmtRp(akhir)}}$. Total diskon $= \\text{${fmtRp(totPot)}} = ${fmtDecTex(totPct, 1)}\\%$, bukan $${d1 + d2}\\%$.</p>`,
      };
    },

    // B7: BS Bentuk Akar, Estimasi & Notasi Ilmiah
    () => {
      const rad = pick([
        {
          k: 2,
          approx: 1.41,
          pairs: [
            [5, 3],
            [5, 4],
            [6, 4],
            [6, 5],
            [7, 5],
          ],
        },
        {
          k: 3,
          approx: 1.73,
          pairs: [
            [4, 3],
            [5, 3],
            [5, 4],
            [6, 4],
            [7, 5],
          ],
        },
        {
          k: 5,
          approx: 2.24,
          pairs: [
            [4, 2],
            [4, 3],
            [5, 3],
            [5, 4],
            [6, 4],
          ],
        },
      ]);
      const [a, b] = pick(rad.pairs);
      const radP = a * a * rad.k;
      const radL = b * b * rad.k;
      const luas = a * b * rad.k;
      const kelCoeff = 2 * (a + b);
      const kelSq = kelCoeff * kelCoeff * rad.k;
      const kelEst = kelCoeff * rad.approx;
      const thr =
        Math.random() < 0.5 ? Math.floor(kelEst) - 2 : Math.ceil(kelEst) + 2;
      const isShorter = kelSq < thr * thr;

      const tMin = pick([15, 20, 25, 30, 35, 40, 45, 50]);
      const dMant = (3 * tMin * 60) / 1000;

      const s1True = Math.random() < 0.5;
      const s2True = Math.random() < 0.5;
      const s3True = Math.random() < 0.5;
      const flags = ensureMixedBool([s1True, s2True, s3True]);
      const claimShorter = flags[1] ? isShorter : !isShorter;

      return {
        id: "B7",
        type: "bs",
        topic: "Bentuk Akar, Estimasi & Notasi Ilmiah",
        prompt: `Sebuah kebun berbentuk persegi panjang berukuran panjang $\\sqrt{${radP}}\\text{ m}$ dan lebar $\\sqrt{${radL}}\\text{ m}$. Pada soal sains terpisah, jarak dua planet adalah $${fmtDecTex(dMant, 1)} \\times 10^8\\text{ km}$ dan kecepatan cahaya $3 \\times 10^5\\text{ km/detik}$. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        statements: [
          `Luas kebun tersebut tepat $${flags[0] ? luas : a * b}\\text{ m}^2$.`,
          `Keliling kebun tersebut ${claimShorter ? "lebih pendek" : "lebih panjang"} dari $${thr}\\text{ m}$.`,
          `Waktu tempuh cahaya untuk jarak tersebut adalah ${flags[2] ? tMin : tMin + 10} menit.`,
        ],
        answer: flags,
        explanation:
          `<p>Sederhanakan akar: $p = ${a}\\sqrt{${rad.k}}\\text{ m}$ dan $l = ${b}\\sqrt{${rad.k}}\\text{ m}$.</p>` +
          `<p><strong>Luas:</strong> $L = ${a}\\sqrt{${rad.k}} \\times ${b}\\sqrt{${rad.k}} = ${a * b} \\times ${rad.k} = ${luas}\\text{ m}^2$.</p>` +
          `<p><strong>Keliling:</strong> $K = 2(${a}\\sqrt{${rad.k}} + ${b}\\sqrt{${rad.k}}) = ${kelCoeff}\\sqrt{${rad.k}} \\approx ${fmtDecTex(kelEst, 2)}\\text{ m}$ (dibandingkan dengan $${thr}\\text{ m}$).</p>` +
          `<p><strong>Waktu cahaya:</strong> $t = \\frac{${fmtDecTex(dMant, 1)} \\times 10^8}{3 \\times 10^5} = ${fmtDecTex(dMant / 3, 1)} \\times 10^3 = ${fmtInt(tMin * 60)}\\text{ detik} = ${tMin}\\text{ menit}$.</p>`,
      };
    },
  ],

  // -----------------------------------------------------
  // 2. ALJABAR (7 GENERATOR)
  // -----------------------------------------------------
  aljabar: [
    // A1: PLSV & Luas Persegi Panjang
    () => {
      const x = randInt(3, 9);
      const a1 = pick([2, 3, 4]);
      const a2 = pick([1, 2].filter((v) => v < a1));
      const b1 = pick([1, 2, 3, 4, 5]);
      const b2 = pick([-2, -1, 1, 2, 3, 4]);
      const p = a1 * x + b1;
      const l = a2 * x + b2;
      if (p <= l || l < 4) return GENERATORS.aljabar[0]();
      const K = 2 * (p + l);
      const L = p * l;

      const pg = buildNumChoices(
        L,
        [
          a1 * x * (a2 * x),
          L - 2 * p,
          L + 2 * l,
          L - 15,
          L + 18,
          (p - 1) * (l + 1),
        ],
        (v) => `$${fmtInt(v)}\\text{ cm}^2$`,
        { allowNeg: false, step: 12 },
      );

      return {
        id: "A1",
        type: "pg",
        topic: "Bentuk Aljabar & PLSV",
        prompt: `Sebuah persegi panjang memiliki panjang $(${fmtLinear(a1, b1)})\\text{ cm}$ dan lebar $(${fmtLinear(a2, b2)})\\text{ cm}$. Jika kelilingnya $${K}\\text{ cm}$, luas persegi panjang tersebut adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>$K = 2(p + l) = 2(${fmtLinear(a1 + a2, b1 + b2)}) = ${fmtLinear(2 * (a1 + a2), 2 * (b1 + b2))} = ${K}$.</p>` +
          `<p>$${2 * (a1 + a2)}x = ${K - 2 * (b1 + b2)} \\implies x = ${x}$.</p>` +
          `<p>Panjang $= ${p}\\text{ cm}$, lebar $= ${l}\\text{ cm}$. Luas $= ${p} \\times ${l} = ${fmtInt(L)}\\text{ cm}^2$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // A2: SPLDV Kontekstual
    () => {
      const nama = pick([
        "Bu Rina",
        "Pak Andi",
        "Bu Nita",
        "Pak Raka",
        "Kak Tio",
      ]);
      const d = randInt(8, 15) * 5000;
      const a = randInt(3, 6) * 5000;
      if (d <= a + 5000) return GENERATORS.aljabar[1]();
      const [c1, c2, c3, c4, t1, t2] = pick([
        [2, 3, 1, 2, 1, 1],
        [3, 2, 2, 3, 1, 1],
        [2, 1, 1, 2, 1, 1],
        [3, 1, 1, 2, 1, 1],
        [2, 3, 1, 1, 1, 2],
        [3, 2, 1, 2, 1, 1],
      ]);
      const tot1 = c1 * d + c2 * a;
      const tot2 = c3 * d + c4 * a;
      const ans = t1 * d + t2 * a;

      const pg = buildNumChoices(
        ans,
        [
          ans - 10000,
          ans + 10000,
          ans + 20000,
          ans - 5000,
          ans + 5000,
          ans + 15000,
        ],
        (v) => fmtRp(v),
        { allowNeg: false, step: 5000 },
      );

      return {
        id: "A2",
        type: "pg",
        topic: "SPLDV Kontekstual",
        prompt: `Di sebuah wahana edukasi, harga ${c1} tiket dewasa dan ${c2} tiket anak-anak adalah ${fmtRp(tot1)}. Harga ${c3} tiket dewasa dan ${c4} tiket anak-anak adalah ${fmtRp(tot2)}. Jika ${nama} membeli ${t1} tiket dewasa dan ${t2} tiket anak-anak, total yang harus dibayar adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Misalkan harga tiket dewasa $= d$ dan anak-anak $= a$:</p>` +
          `<p>(1) $${c1}d + ${c2}a = ${fmtInt(tot1)}$ dan (2) $${c3}d + ${c4}a = ${fmtInt(tot2)}$.</p>` +
          `<p>Dengan eliminasi (kalikan (1) dengan ${c3} dan (2) dengan ${c1}), diperoleh $a = \\text{${fmtRp(a)}}$ dan $d = \\text{${fmtRp(d)}}$.</p>` +
          `<p>Total $${t1}d + ${t2}a = ${t1}(${fmtInt(d)}) + ${t2}(${fmtInt(a)}) = \\text{${fmtRp(ans)}}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // A3: Fungsi Linear
    () => {
      const a = pick([-4, -3, -2, 2, 3, 4, 5]);
      const b = pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
      const x1 = randInt(-2, 3);
      const dx = randInt(2, 5);
      const x2 = x1 + dx;
      const y1 = a * x1 + b;
      const y2 = a * x2 + b;
      const xTarget = pick(
        [-5, -4, -3, -2, 6, 7, 8].filter((v) => v !== x1 && v !== x2),
      );
      const ans = a * xTarget + b;

      const pg = buildNumChoices(
        ans,
        [ans + a, ans - a, ans + 3, ans - 3, -a * xTarget + b, a * xTarget - b],
        (v) => `$${v}$`,
        { allowNeg: true, step: 2 },
      );

      return {
        id: "A3",
        type: "pg",
        topic: "Relasi & Fungsi Linear",
        prompt: `Diketahui suatu fungsi linear $f(x) = ax + b$. Jika $f(${x1}) = ${y1}$ dan $f(${x2}) = ${y2}$, nilai $f(${xTarget})$ adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>$${x1}a + b = ${y1}$ dan $${x2}a + b = ${y2}$. Kurangkan keduanya: $${dx}a = ${y2 - y1} \\implies a = ${a}$.</p>` +
          `<p>Substitusi: $${a}(${x1}) + b = ${y1} \\implies b = ${b}$, sehingga $f(x) = ${fmtLinear(a, b)}$.</p>` +
          `<p>$f(${xTarget}) = ${a}(${xTarget}) ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${ans}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // A4: Deret Aritmetika (Kursi Gedung)
    () => {
      const a = randInt(12, 26);
      const b = randInt(2, 6);
      const n = pick([10, 12, 14, 16, 18]);
      const un = a + (n - 1) * b;
      const sn = (n / 2) * (a + un);

      const pg = buildNumChoices(
        sn,
        [
          sn - n * b,
          sn + n * b,
          sn - 2 * a,
          sn + 2 * a,
          n * un,
          sn + 24,
          sn - 24,
        ],
        (v) => `${fmtInt(v)} kursi`,
        { allowNeg: false, step: 12 },
      );

      return {
        id: "A4",
        type: "pg",
        topic: "Barisan & Deret Aritmetika",
        prompt: `Sebuah gedung pertunjukan memiliki ${n} baris kursi. Baris paling depan memuat ${a} kursi, dan setiap baris di belakangnya selalu bertambah ${b} kursi dari baris sebelumnya. Jumlah seluruh kursi di gedung tersebut adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Diketahui $a = ${a}$, $b = ${b}$, dan $n = ${n}$.</p>` +
          `<p>Baris terakhir: $U_{${n}} = ${a} + (${n} - 1)(${b}) = ${a} + ${(n - 1) * b} = ${un}$ kursi.</p>` +
          `<p>Total kursi: $S_{${n}} = \\frac{${n}}{2}(${a} + ${un}) = ${n / 2} \\times ${a + un} = ${fmtInt(sn)}$ kursi.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // A5: MCMA Gradien & Persamaan Garis
    () => {
      const m = pick([-3, -2, -1, 1, 2, 3]);
      const x1 = randInt(-3, 3);
      const y1 = randInt(-4, 5);
      const dx = randInt(2, 5);
      const x2 = x1 + dx;
      const y2 = y1 + m * dx;
      const c = y1 - m * x1;
      if (c === 0) return GENERATORS.aljabar[4]();
      const c2 = c + pick([-5, -4, 3, 4, 5, 6].filter((d) => c + d !== 0));
      const mask = pickTrueMask4();

      const mcma = buildMcma([
        {
          isTrue: mask[0],
          text: `Gradien garis $g$ adalah $${mask[0] ? m : -m}$.`,
        },
        {
          isTrue: mask[1],
          text: `Persamaan garis $g$ adalah $${mask[1] ? fmtEqLine(m, c) : fmtEqLine(m, -c)}$.`,
        },
        {
          isTrue: mask[2],
          text: `Garis $g$ memotong sumbu-$Y$ di titik $${mask[2] ? `(0, ${c})` : `(0, ${-c})`}$.`,
        },
        {
          isTrue: mask[3],
          text: `Garis $h: ${mask[3] ? fmtEqLine(m, c2) : fmtEqLine(-m, c2)}$ sejajar dengan garis $g$.`,
        },
      ]);

      return {
        id: "A5",
        type: "mcma",
        topic: "Gradien & Persamaan Garis Lurus",
        prompt: `Sebuah garis lurus $g$ melalui titik $A(${x1}, ${y1})$ dan $B(${x2}, ${y2})$. Pilih <strong>semua pernyataan yang benar</strong> tentang garis $g$!`,
        options: mcma.options,
        answer: mcma.answer,
        explanation:
          `<p>Gradien: $m = \\frac{${y2} - (${y1})}{${x2} - (${x1})} = \\frac{${y2 - y1}}{${dx}} = ${m}$.</p>` +
          `<p>Persamaan garis: $y - (${y1}) = ${m}(x - (${x1})) \\implies ${fmtEqLine(m, c)}$.</p>` +
          `<p>Titik potong sumbu-$Y$ (saat $x = 0$) adalah $(0, ${c})$. Garis sejajar harus memiliki gradien sama, yaitu $m = ${m}$.</p>`,
      };
    },

    // A6: BS PtLSV (Ekspedisi)
    () => {
      const nama = pick(["Dita", "Raka", "Salsa", "Fajar", "Nadia"]);
      const dasar = pick([8000, 10000, 12000, 15000, 18000, 20000]);
      const perKg = pick([3000, 3500, 4000, 4500, 5000, 6000]);
      const maxKg = randInt(5, 11);
      const validSisa = [500, 1000, 1500, 2000, 2500, 3000].filter(
        (s) => s < perKg,
      );
      const sisa = pick(validSisa);
      const budget = dasar + perKg * maxKg + sisa;
      const xMaxFloat = (budget - dasar) / perKg;

      const flags = ensureMixedBool([
        Math.random() < 0.6,
        Math.random() < 0.5,
        Math.random() < 0.5,
      ]);

      return {
        id: "A6",
        type: "bs",
        topic: "Pertidaksamaan Linear Satu Variabel (PtLSV)",
        prompt: `Sebuah jasa ekspedisi menerapkan tarif dasar ${fmtRp(dasar)} ditambah ${fmtRp(perKg)} per kg berat paket. ${nama} hanya memiliki anggaran paling banyak ${fmtRp(budget)} untuk mengirim paket seberat $x$ kg (bilangan bulat kg). Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        statements: [
          `Model matematika yang sesuai adalah $${fmtInt(dasar)} + ${fmtInt(perKg)}x ${flags[0] ? "\\le" : "\\ge"} ${fmtInt(budget)}$.`,
          `Berat maksimal bilangan bulat paket yang bisa dikirim ${nama} adalah ${flags[1] ? maxKg : maxKg + 1} kg.`,
          `Jika ${nama} mengirim paket ${maxKg} kg, masih ada sisa anggaran sebesar ${fmtRp(flags[2] ? sisa : sisa + 1500)}.`,
        ],
        answer: flags,
        explanation:
          `<p>Frasa &ldquo;paling banyak&rdquo; berarti tanda $\\le$: $${fmtInt(dasar)} + ${fmtInt(perKg)}x \\le ${fmtInt(budget)}$.</p>` +
          `<p>$${fmtInt(perKg)}x \\le ${fmtInt(budget - dasar)} \\implies x \\le ${fmtDecTex(xMaxFloat, 2)}$. Jadi berat bulat maksimal $= ${maxKg}$ kg.</p>` +
          `<p>Biaya ${maxKg} kg $= ${fmtInt(dasar)} + ${fmtInt(perKg)}(${maxKg}) = \\text{${fmtRp(dasar + perKg * maxKg)}}$, sisa $= \\text{${fmtRp(sisa)}}$.</p>`,
      };
    },

    // A7: BS Pola Bilangan & Pertumbuhan Geometri
    () => {
      const b0 = pick([2, 3, 4, 5, 6, 8, 10]);
      const iv = pick([15, 20, 30]);
      const n1 = 60 / iv;
      const n2 = 120 / iv;
      const c1 = b0 * Math.pow(2, n1);
      const c2 = b0 * Math.pow(2, n2);

      const u1 = randInt(3, 6);
      const diff = randInt(2, 5);
      const u2 = u1 + diff;
      const u3 = u1 + 2 * diff;
      const targetN = randInt(12, 22);
      const uTarget = u1 + (targetN - 1) * diff;

      const flags = ensureMixedBool([
        Math.random() < 0.5,
        Math.random() < 0.5,
        Math.random() < 0.5,
      ]);

      return {
        id: "A7",
        type: "bs",
        topic: "Pola Bilangan & Pertumbuhan Geometri",
        prompt: `Mula-mula ada ${b0} ekor bakteri yang selalu membelah diri menjadi 2 setiap ${iv} menit. Di meja lain, dibuat pola batang korek api: pola ke-1 membutuhkan ${u1} batang, pola ke-2 membutuhkan ${u2} batang, pola ke-3 membutuhkan ${u3} batang, dan seterusnya dengan selisih tetap. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        statements: [
          `Setelah 1 jam, jumlah bakteri menjadi ${fmtInt(flags[0] ? c1 : c1 / 2)} ekor.`,
          `Setelah 2 jam, jumlah bakteri menjadi ${fmtInt(flags[1] ? c2 : c2 / 2)} ekor.`,
          `Banyak batang korek api pada pola ke-${targetN} adalah ${flags[2] ? uTarget : uTarget - diff} batang.`,
        ],
        answer: flags,
        explanation:
          `<p>1 jam $= ${n1}$ kali pembelahan $\\implies ${b0} \\times 2^{${n1}} = ${fmtInt(c1)}$ ekor.</p>` +
          `<p>2 jam $= ${n2}$ kali pembelahan $\\implies ${b0} \\times 2^{${n2}} = ${fmtInt(c2)}$ ekor.</p>` +
          `<p>Pola korek api: $U_n = ${u1} + (n - 1)(${diff}) \\implies U_{${targetN}} = ${u1} + ${targetN - 1}(${diff}) = ${uTarget}$ batang.</p>`,
      };
    },
  ],

  // -----------------------------------------------------
  // 3. GEOMETRI DAN PENGUKURAN (7 GENERATOR)
  // -----------------------------------------------------
  geometri: [
    // G1: Hubungan Garis & Sudut (Dynamic SVG)
    () => {
      let a1, a2, b1, b2, x, ang1, ang2;
      for (let tries = 0; tries < 80; tries++) {
        a1 = pick([2, 3, 4]);
        a2 = pick([1, 2, 3]);
        ang1 = randInt(100, 128);
        ang2 = 180 - ang1;
        x = randInt(16, 32);
        b1 = ang1 - a1 * x;
        b2 = ang2 - a2 * x;
        if (Math.abs(b1) <= 35 && Math.abs(b2) <= 35 && b1 !== 0 && b2 !== 0)
          break;
      }
      const askMax = Math.random() < 0.65;
      const ans = askMax ? ang1 : ang2;
      const other = askMax ? ang2 : ang1;
      const expr1 = `(${fmtLinear(a1, b1)})°`;
      const expr2 = `(${fmtLinear(a2, b2)})°`;

      const pg = buildNumChoices(
        ans,
        [x, other, ans + 8, ans - 6, ans + 12, 180 - x],
        (v) => `$${v}^\\circ$`,
        { allowNeg: false, step: 4 },
      );

      return {
        id: "G1",
        type: "pg",
        topic: "Hubungan Garis & Sudut",
        prompt: `Perhatikan gambar dua garis sejajar $k \\parallel l$ yang dipotong garis transversal $m$. Besar sudut <strong>${askMax ? "terbesar" : "terkecil"}</strong> di antara kedua sudut yang ditandai adalah ...`,
        visual: `
          <svg viewBox="0 0 330 142" width="330" height="142" aria-label="Diagram dua garis sejajar">
            <line x1="20" y1="40" x2="300" y2="40" stroke="#1e293b" stroke-width="2.5"/>
            <line x1="20" y1="105" x2="300" y2="105" stroke="#1e293b" stroke-width="2.5"/>
            <line x1="205" y1="12" x2="115" y2="130" stroke="#2563eb" stroke-width="2.5"/>
            <polyline points="55,35 64,40 55,45" fill="none" stroke="#1e293b" stroke-width="2"/>
            <polyline points="55,100 64,105 55,110" fill="none" stroke="#1e293b" stroke-width="2"/>
            <path d="M 206 40 A 22 22 0 0 1 170 57" fill="rgba(249,115,22,0.18)" stroke="#ea580c" stroke-width="2"/>
            <path d="M 147 88 A 22 22 0 0 1 156 105" fill="rgba(37,99,235,0.18)" stroke="#2563eb" stroke-width="2"/>
            <text x="305" y="44" font-size="13" font-weight="700" fill="#0f172a">k</text>
            <text x="305" y="109" font-size="13" font-weight="700" fill="#0f172a">l</text>
            <text x="208" y="16" font-size="13" font-weight="700" fill="#2563eb">m</text>
            <text x="202" y="61" font-size="12" font-weight="700" fill="#c2410c">${expr1}</text>
            <text x="163" y="96" font-size="12" font-weight="700" fill="#1d4ed8">${expr2}</text>
          </svg>`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Kedua sudut merupakan <strong>sudut dalam sepihak</strong> sehingga jumlahnya $180^\\circ$:</p>` +
          `<p>$(${fmtLinear(a1, b1)}) + (${fmtLinear(a2, b2)}) = 180 \\implies ${fmtLinear(a1 + a2, b1 + b2)} = 180 \\implies ${a1 + a2}x = ${180 - (b1 + b2)} \\implies x = ${x}$.</p>` +
          `<p>Sudut 1 $= ${ang1}^\\circ$, sudut 2 $= ${ang2}^\\circ$. Jadi sudut ${askMax ? "terbesar" : "terkecil"} $= ${ans}^\\circ$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // G2: Teorema Pythagoras (Tangga / Papan Bergeser)
    () => {
      const cfg = pick([
        { L: 25, d1: 7, h1: 24, d2: 15, h2: 20, unit: "meter", obj: "tangga" },
        { L: 25, d1: 7, h1: 24, d2: 20, h2: 15, unit: "meter", obj: "tangga" },
        { L: 25, d1: 15, h1: 20, d2: 24, h2: 7, unit: "meter", obj: "tangga" },
        { L: 20, d1: 12, h1: 16, d2: 16, h2: 12, unit: "meter", obj: "tangga" },
        {
          L: 50,
          d1: 14,
          h1: 48,
          d2: 30,
          h2: 40,
          unit: "dm",
          obj: "papan kayu",
        },
        {
          L: 50,
          d1: 30,
          h1: 40,
          d2: 48,
          h2: 14,
          unit: "dm",
          obj: "papan kayu",
        },
        { L: 65, d1: 16, h1: 63, d2: 25, h2: 60, unit: "cm", obj: "tongkat" },
        { L: 65, d1: 25, h1: 60, d2: 39, h2: 52, unit: "cm", obj: "tongkat" },
        { L: 65, d1: 33, h1: 56, d2: 52, h2: 39, unit: "cm", obj: "tongkat" },
        { L: 65, d1: 16, h1: 63, d2: 33, h2: 56, unit: "cm", obj: "tongkat" },
      ]);
      const shift = cfg.d2 - cfg.d1;
      const drop = cfg.h1 - cfg.h2;

      const pg = buildNumChoices(
        drop,
        [cfg.h2, shift, drop + 3, drop + 5, drop - 2, cfg.d2],
        (v) => `${v} ${cfg.unit}`,
        { allowNeg: false, step: 2 },
      );

      return {
        id: "G2",
        type: "pg",
        topic: "Teorema Pythagoras",
        prompt: `Sebuah ${cfg.obj} sepanjang ${cfg.L} ${cfg.unit} disandarkan ke dinding vertikal dengan jarak kaki ${cfg.obj} ke dasar dinding ${cfg.d1} ${cfg.unit}. Jika kaki ${cfg.obj} digeser menjauhi dinding sejauh ${shift} ${cfg.unit} lagi, ujung atasnya akan turun sejauh ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Tinggi awal: $t_1 = \\sqrt{${cfg.L}^2 - ${cfg.d1}^2} = \\sqrt{${cfg.L * cfg.L} - ${cfg.d1 * cfg.d1}} = \\sqrt{${cfg.h1 * cfg.h1}} = ${cfg.h1}\\text{ ${cfg.unit}}$.</p>` +
          `<p>Jarak baru $= ${cfg.d1} + ${shift} = ${cfg.d2}\\text{ ${cfg.unit}}$.</p>` +
          `<p>Tinggi baru: $t_2 = \\sqrt{${cfg.L}^2 - ${cfg.d2}^2} = \\sqrt{${cfg.L * cfg.L} - ${cfg.d2 * cfg.d2}} = \\sqrt{${cfg.h2 * cfg.h2}} = ${cfg.h2}\\text{ ${cfg.unit}}$.</p>` +
          `<p>Turun sejauh $= ${cfg.h1} - ${cfg.h2} = ${drop}\\text{ ${cfg.unit}}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // G3: Skala & Luas Sebenarnya
    () => {
      const scale = pick([100, 150, 200, 250, 300, 400, 500]);
      const needEven = scale % 100 !== 0;
      const pool = needEven ? [4, 6, 8, 10, 12] : [3, 4, 5, 6, 7, 8, 9, 10];
      const pCm = pick(pool.filter((v) => v > pool[0]));
      const lCm = pick(pool.filter((v) => v < pCm));
      const pM = (pCm * scale) / 100;
      const lM = (lCm * scale) / 100;
      const luas = pM * lM;

      const pg = buildNumChoices(
        luas,
        [pCm * lCm, (pCm * lCm * scale) / 100, luas * 10, luas / 10, luas * 2],
        (v) => `$${fmtDecTex(v, 1)}\\text{ m}^2$`,
        { allowNeg: false, step: 15 },
      );

      return {
        id: "G3",
        type: "pg",
        topic: "Skala & Luas Bangun Datar",
        prompt: `Pada denah taman berskala $1 : ${scale}$, sebuah kolam berbentuk persegi panjang digambar dengan ukuran $${pCm}\\text{ cm} \\times ${lCm}\\text{ cm}$. Luas sebenarnya kolam tersebut adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Panjang sebenarnya $= ${pCm} \\times ${scale} = ${fmtInt(pCm * scale)}\\text{ cm} = ${fmtDecTex(pM)}\\text{ m}$.</p>` +
          `<p>Lebar sebenarnya $= ${lCm} \\times ${scale} = ${fmtInt(lCm * scale)}\\text{ cm} = ${fmtDecTex(lM)}\\text{ m}$.</p>` +
          `<p>Luas sebenarnya $= ${fmtDecTex(pM)} \\times ${fmtDecTex(lM)} = ${fmtDecTex(luas)}\\text{ m}^2$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // G4: Kesebangunan Segitiga (Dynamic SVG)
    () => {
      const adUnit = randInt(2, 5);
      const dbUnit = randInt(1, 4);
      const abUnit = adUnit + dbUnit;
      const s1 = randInt(1, 3);
      const s2 = randInt(2, 5);
      const AD = adUnit * s1;
      const DB = dbUnit * s1;
      const AB = abUnit * s1;
      const DE = adUnit * s2;
      const BC = abUnit * s2;

      const ratioVis = Math.min(0.72, Math.max(0.38, AD / AB));
      const yD = 20 + ratioVis * 130;
      const xD = 150 - ratioVis * 95;
      const xE = 150 + ratioVis * 95;
      const trap = Number(((DE * DB) / AD).toFixed(1));

      const pg = buildNumChoices(
        BC,
        [trap, BC - DE, BC + 3, BC - 2, DE + DB, BC + 4],
        (v) => `${fmtDec(v, 1)} cm`,
        { allowNeg: false, step: 2 },
      );

      return {
        id: "G4",
        type: "pg",
        topic: "Kesebangunan Segitiga",
        prompt: `Pada segitiga $\\triangle ABC$, ruas garis $DE$ sejajar $BC$. Jika $AD = ${AD}\\text{ cm}$, $DB = ${DB}\\text{ cm}$, dan $DE = ${DE}\\text{ cm}$, panjang sisi $BC$ adalah ...`,
        visual: `
          <svg viewBox="0 0 300 178" width="300" height="178" aria-label="Segitiga sebangun ABC dan ADE">
            <polygon points="150,20 55,150 245,150" fill="rgba(37,99,235,0.06)" stroke="#1e293b" stroke-width="2.5"/>
            <line x1="${xD.toFixed(1)}" y1="${yD.toFixed(1)}" x2="${xE.toFixed(1)}" y2="${yD.toFixed(1)}" stroke="#ea580c" stroke-width="2.5"/>
            <polyline points="145,${(yD - 5).toFixed(1)} 153,${yD.toFixed(1)} 145,${(yD + 5).toFixed(1)}" fill="none" stroke="#ea580c" stroke-width="2"/>
            <polyline points="145,145 153,150 145,155" fill="none" stroke="#1e293b" stroke-width="2"/>
            <text x="146" y="14" font-size="13" font-weight="800" fill="#0f172a">A</text>
            <text x="38" y="158" font-size="13" font-weight="800" fill="#0f172a">B</text>
            <text x="251" y="158" font-size="13" font-weight="800" fill="#0f172a">C</text>
            <text x="${(xD - 18).toFixed(1)}" y="${(yD + 4).toFixed(1)}" font-size="13" font-weight="800" fill="#c2410c">D</text>
            <text x="${(xE + 7).toFixed(1)}" y="${(yD + 4).toFixed(1)}" font-size="13" font-weight="800" fill="#c2410c">E</text>
            <text x="${((150 + xD) / 2 - 34).toFixed(1)}" y="${((20 + yD) / 2).toFixed(1)}" font-size="12" font-weight="700" fill="#334155">${AD} cm</text>
            <text x="${((xD + 55) / 2 - 34).toFixed(1)}" y="${((yD + 150) / 2 + 4).toFixed(1)}" font-size="12" font-weight="700" fill="#334155">${DB} cm</text>
            <text x="150" y="${(yD - 9).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#c2410c">${DE} cm</text>
            <text x="150" y="169" text-anchor="middle" font-size="12" font-weight="700" fill="#1d4ed8">? cm</text>
          </svg>`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Segitiga $\\triangle ADE \\sim \\triangle ABC$ dengan sisi penuh $AB = AD + DB = ${AD} + ${DB} = ${AB}\\text{ cm}$.</p>` +
          `<p>$$\\frac{AD}{AB} = \\frac{DE}{BC} \\implies \\frac{${AD}}{${AB}} = \\frac{${DE}}{BC} \\implies BC = \\frac{${AB * DE}}{${AD}} = ${BC}\\text{ cm}$$</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // G5: MCMA Transformasi Geometri Tunggal
    () => {
      let x = 0,
        y = 0;
      while (x === 0 || y === 0 || Math.abs(x) === Math.abs(y)) {
        x = randInt(-5, 6);
        y = randInt(-5, 6);
      }
      const tx = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
      const ty = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
      const refAxis = pick(["X", "Y"]);
      const refTrue = refAxis === "X" ? [x, -y] : [-x, y];
      const refFalse = refAxis === "X" ? [-x, -y] : [x, -y];
      const rotDir = pick([
        {
          label: "90^\\circ$ berlawanan arah jarum jam",
          ok: [-y, x],
          bad: [y, -x],
          rule: "(-y, x)",
        },
        {
          label: "90^\\circ$ searah jarum jam",
          ok: [y, -x],
          bad: [-y, x],
          rule: "(y, -x)",
        },
        { label: "180^\\circ$", ok: [-x, -y], bad: [y, x], rule: "(-x, -y)" },
      ]);
      const k = pick([2, 3, -2]);
      const mask = pickTrueMask4();

      const mcma = buildMcma([
        {
          isTrue: mask[0],
          text: `Translasi $T(${tx}, ${ty})$ menghasilkan bayangan $P'(${mask[0] ? x + tx : x - tx}, ${mask[0] ? y + ty : y + ty})$.`,
        },
        {
          isTrue: mask[1],
          text: `Refleksi terhadap sumbu-$${refAxis}$ menghasilkan bayangan $P'(${(mask[1] ? refTrue : refFalse)[0]}, ${(mask[1] ? refTrue : refFalse)[1]})$.`,
        },
        {
          isTrue: mask[2],
          text: `Rotasi $${rotDir.label} berpusat di $O(0, 0)$ menghasilkan $P'(${(mask[2] ? rotDir.ok : rotDir.bad)[0]}, ${(mask[2] ? rotDir.ok : rotDir.bad)[1]})$.`,
        },
        {
          isTrue: mask[3],
          text: `Dilatasi berpusat di $O(0, 0)$ dengan faktor skala $k = ${k}$ menghasilkan $P'(${mask[3] ? k * x : k * x}, ${mask[3] ? k * y : y})$.`,
        },
      ]);

      return {
        id: "G5",
        type: "mcma",
        topic: "Transformasi Geometri Tunggal",
        prompt: `Titik $P(${x}, ${y})$ dikenai masing-masing transformasi tunggal berikut secara terpisah (dimulai dari titik $P$ awal). Pilih <strong>semua pernyataan yang benar</strong>!`,
        options: mcma.options,
        answer: mcma.answer,
        explanation:
          `<p>Translasi: $(${x} + (${tx}), ${y} + (${ty})) = (${x + tx}, ${y + ty})$.</p>` +
          `<p>Refleksi sumbu-$${refAxis}$: $(${refTrue[0]}, ${refTrue[1]})$.</p>` +
          `<p>Rotasi $${rotDir.label}: $(x, y) \\to ${rotDir.rule} = (${rotDir.ok[0]}, ${rotDir.ok[1]})$.</p>` +
          `<p>Dilatasi $k = ${k}$: $(${k} \\times ${x}, ${k} \\times (${y})) = (${k * x}, ${k * y})$.</p>`,
      };
    },

    // G6: BS Tabung (Volume & Luas Permukaan)
    () => {
      const r = pick([7, 14]);
      const t =
        r === 7 ? pick([10, 12, 15, 18, 20, 25, 30]) : pick([10, 12, 15, 20]);
      const luasAlas = (22 / 7) * r * r;
      const luasSelimut = 2 * (22 / 7) * r * t;
      const volCm3 = luasAlas * t;
      const volLiter = volCm3 / 1000;
      const lpTertutup = luasSelimut + 2 * luasAlas;
      const lpTanpaTutup = luasSelimut + luasAlas;

      const flags = ensureMixedBool([
        Math.random() < 0.5,
        Math.random() < 0.5,
        Math.random() < 0.45,
      ]);

      return {
        id: "G6",
        type: "bs",
        topic: "Bangun Ruang Sisi Lengkung (Tabung)",
        prompt: `Sebuah wadah kaleng berbentuk tabung tertutup memiliki jari-jari alas $r = ${r}\\text{ cm}$ dan tinggi $t = ${t}\\text{ cm}$ (gunakan $\\pi = \\frac{22}{7}$). Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        statements: [
          `Volume maksimal wadah tersebut adalah ${fmtDec(flags[0] ? volLiter : volLiter + 0.5, 2)} liter.`,
          `Luas selimut tabung adalah $${fmtInt(flags[1] ? luasSelimut : luasSelimut / 2)}\\text{ cm}^2$.`,
          `Luas permukaan seluruh wadah tertutup adalah $${fmtInt(flags[2] ? lpTertutup : lpTanpaTutup)}\\text{ cm}^2$.`,
        ],
        answer: flags,
        explanation:
          `<p><strong>Volume:</strong> $V = \\frac{22}{7} \\times ${r}^2 \\times ${t} = ${fmtInt(volCm3)}\\text{ cm}^3 = ${fmtDecTex(volLiter, 2)}\\text{ liter}$.</p>` +
          `<p><strong>Luas selimut:</strong> $2 \\times \\frac{22}{7} \\times ${r} \\times ${t} = ${fmtInt(luasSelimut)}\\text{ cm}^2$.</p>` +
          `<p><strong>Luas wadah tertutup:</strong> $L_p = ${fmtInt(luasSelimut)} + 2(${fmtInt(luasAlas)}) = ${fmtInt(lpTertutup)}\\text{ cm}^2$. (Hati-hati, $${fmtInt(lpTanpaTutup)}\\text{ cm}^2$ adalah tanpa tutup).</p>`,
      };
    },

    // G7: BS Jaring-Jaring Kubus (Nomor Diacak + Dynamic SVG)
    () => {
      const lbl = shuffle([1, 2, 3, 4, 5, 6]);
      const s = randInt(5, 14);
      const lp = 6 * s * s;
      const flags = ensureMixedBool([
        Math.random() < 0.5,
        Math.random() < 0.5,
        Math.random() < 0.5,
      ]);
      const wrongTop = pick([lbl[0], lbl[3], lbl[5]]);
      const wrongPair = pick([lbl[1], lbl[3]]);

      return {
        id: "G7",
        type: "bs",
        topic: "Jaring-Jaring & Luas Permukaan Kubus",
        prompt: `Perhatikan jaring-jaring kubus bernomor 1 sampai 6 di bawah ini. Setiap persegi berukuran sama. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        visual: `
          <svg viewBox="0 0 280 198" width="280" height="198" aria-label="Jaring-jaring kubus">
            <rect x="88" y="20" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
            <rect x="36" y="72" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
            <rect x="88" y="72" width="52" height="52" fill="#ffedd5" stroke="#ea580c" stroke-width="2.5"/>
            <rect x="140" y="72" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
            <rect x="192" y="72" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
            <rect x="88" y="124" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
            <text x="114" y="52" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${lbl[0]}</text>
            <text x="62" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${lbl[1]}</text>
            <text x="114" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#c2410c">${lbl[2]}</text>
            <text x="166" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${lbl[3]}</text>
            <text x="218" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${lbl[4]}</text>
            <text x="114" y="156" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${lbl[5]}</text>
          </svg>`,
        statements: [
          `Jika persegi nomor ${lbl[2]} menjadi alas, maka sisi tutup (atas) adalah nomor ${flags[0] ? lbl[4] : wrongTop}.`,
          `Persegi nomor ${lbl[0]} berhadapan dengan persegi nomor ${flags[1] ? lbl[5] : wrongPair}.`,
          `Jika panjang rusuk kubus ${s} cm, luas total jaring-jaring tersebut adalah $${fmtInt(flags[2] ? lp : 4 * s * s)}\\text{ cm}^2$.`,
        ],
        answer: flags,
        explanation:
          `<p>Pasangan sisi yang saling berhadapan: <strong>${lbl[2]} &harr; ${lbl[4]}</strong> (alas &amp; tutup), <strong>${lbl[1]} &harr; ${lbl[3]}</strong> (kiri &amp; kanan), dan <strong>${lbl[0]} &harr; ${lbl[5]}</strong> (belakang &amp; depan).</p>` +
          `<p>Luas total jaring-jaring kubus $= 6s^2 = 6 \\times ${s}^2 = 6 \\times ${s * s} = ${fmtInt(lp)}\\text{ cm}^2$.</p>`,
      };
    },
  ],

  // -----------------------------------------------------
  // 4. DATA DAN PELUANG (7 GENERATOR)
  // -----------------------------------------------------
  peluang: [
    // P1: Diagram Lingkaran (Dynamic SVG)
    () => {
      const N = pick([120, 180, 200, 240, 300, 360]);
      const [pA, pB, pC, pD] = pick([
        [35, 25, 20, 20],
        [40, 20, 15, 25],
        [30, 25, 15, 30],
        [35, 15, 25, 25],
        [45, 20, 20, 15],
        [40, 25, 20, 15],
        [30, 35, 20, 15],
        [25, 30, 15, 30],
      ]);
      const degC = Math.round(pC * 3.6);
      const nA = (pA * N) / 100;
      const nB = (pB * N) / 100;
      const nC = (pC * N) / 100;
      const ans = Math.abs(nA - nC);

      const slices = [
        {
          name: "Pramuka",
          pct: pA,
          label: `${pA}%`,
          legend: `${pA}%`,
          color: "#2563eb",
        },
        {
          name: "Futsal",
          pct: pB,
          label: `${pB}%`,
          legend: `${pB}%`,
          color: "#16a34a",
        },
        {
          name: "Basket",
          pct: pC,
          label: `${degC}°`,
          legend: `${degC}°`,
          color: "#f97316",
        },
        {
          name: "Seni Musik",
          pct: pD,
          label: `${pD}%`,
          legend: `${pD}%`,
          color: "#8b5cf6",
        },
      ];
      let cur = 0;
      let svgPaths = "";
      let svgTexts = "";
      let svgLegend = "";
      slices.forEach((sl, idx) => {
        const span = sl.pct * 3.6;
        const start = cur;
        const end = cur + span;
        cur = end;
        const midRad = (((start + end) / 2 - 90) * Math.PI) / 180;
        const lr = sl.pct <= 15 ? 53 : 47;
        const tx = 98 + lr * Math.cos(midRad);
        const ty = 98 + lr * Math.sin(midRad) + 4;
        svgPaths += `<path d="${pieSlicePath(98, 98, 78, start, end)}" fill="${sl.color}" stroke="#fff" stroke-width="2"/>`;
        svgTexts += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#fff">${sl.label}</text>`;
        const ly = 48 + idx * 30;
        svgLegend += `<rect x="206" y="${ly}" width="14" height="14" rx="3" fill="${sl.color}"/>`;
        svgLegend += `<text x="228" y="${ly + 12}" font-size="13" font-weight="700" fill="#0f172a">${sl.name} (${sl.legend})</text>`;
      });

      const pg = buildNumChoices(
        ans,
        [nA + nC, nA, nC, Math.abs(nA - nB), ans + 12, ans - 6, ans + 6],
        (v) => `${v} siswa`,
        { allowNeg: false, step: 6 },
      );

      return {
        id: "P1",
        type: "pg",
        topic: "Interpretasi Diagram Lingkaran",
        prompt: `Diagram lingkaran menunjukkan pilihan ekstrakurikuler dari <strong>${N} siswa</strong> kelas IX. Selisih banyak siswa yang mengikuti <strong>Pramuka</strong> dan <strong>Basket</strong> adalah ...`,
        visual: `<svg viewBox="0 0 368 196" width="368" height="196" aria-label="Diagram lingkaran ekstrakurikuler">${svgPaths}${svgTexts}${svgLegend}</svg>`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Pramuka $= ${pA}\\% \\times ${N} = ${nA}$ siswa.</p>` +
          `<p>Basket $= \\frac{${degC}^\\circ}{360^\\circ} \\times ${N} = ${nC}$ siswa.</p>` +
          `<p>Selisih $= |${nA} - ${nC}| = ${ans}$ siswa.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // P2: Rata-Rata Gabungan (Nilai Susulan)
    () => {
      const valid = [];
      for (const n1 of [14, 15, 16, 18, 20, 22, 24, 28]) {
        for (const k of [2, 3, 4]) {
          for (const dAvg of [1, 2]) {
            if ((n1 * dAvg) % k !== 0) continue;
            const add = (n1 * dAvg) / k;
            const maxAvg1 = 100 - dAvg - add;
            if (maxAvg1 >= 70) valid.push({ n1, k, dAvg, add, maxAvg1 });
          }
        }
      }
      const cfg = pick(valid);
      const avg1 = randInt(68, Math.min(80, cfg.maxAvg1));
      const avg2 = avg1 + cfg.dAvg;
      const tot1 = cfg.n1 * avg1;
      const tot2 = (cfg.n1 + cfg.k) * avg2;
      const susTotal = tot2 - tot1;
      const ans = susTotal / cfg.k;

      const pg = buildNumChoices(
        ans,
        [ans - 3, ans + 3, ans - 2, ans + 4, avg2 + cfg.dAvg, ans + 2],
        (v) => `${v}`,
        { allowNeg: false, step: 2 },
      );

      return {
        id: "P2",
        type: "pg",
        topic: "Rata-Rata Gabungan (Nilai Susulan)",
        prompt: `Rata-rata nilai ulangan Matematika ${cfg.n1} siswa adalah ${avg1}. Setelah ${cfg.k} siswa mengikuti ujian susulan, rata-rata seluruh kelas menjadi ${avg2}. Jika nilai ke-${cfg.k} siswa susulan itu sama besar, nilai masing-masing siswa susulan adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Jumlah nilai awal $= ${cfg.n1} \\times ${avg1} = ${fmtInt(tot1)}$.</p>` +
          `<p>Jumlah nilai baru (${cfg.n1 + cfg.k} siswa) $= ${cfg.n1 + cfg.k} \\times ${avg2} = ${fmtInt(tot2)}$.</p>` +
          `<p>Jumlah nilai ${cfg.k} siswa susulan $= ${fmtInt(tot2)} - ${fmtInt(tot1)} = ${susTotal}$.</p>` +
          `<p>Nilai masing-masing $= \\frac{${susTotal}}{${cfg.k}} = ${ans}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // P3: Peluang Kejadian Tunggal (Dua Dadu)
    () => {
      const ev = pick([
        { label: "berjumlah 5", match: (a, b) => a + b === 5 },
        { label: "berjumlah 6", match: (a, b) => a + b === 6 },
        { label: "berjumlah 7", match: (a, b) => a + b === 7 },
        { label: "berjumlah 8", match: (a, b) => a + b === 8 },
        { label: "berjumlah 9", match: (a, b) => a + b === 9 },
        { label: "berjumlah 10", match: (a, b) => a + b === 10 },
        { label: "berjumlah lebih dari 8", match: (a, b) => a + b > 8 },
        { label: "berjumlah kurang dari 6", match: (a, b) => a + b < 6 },
        { label: "berjumlah kelipatan 4", match: (a, b) => (a + b) % 4 === 0 },
        {
          label: "berjumlah bilangan prima",
          match: (a, b) => [2, 3, 5, 7, 11].includes(a + b),
        },
      ]);
      const pairs = [];
      for (let a = 1; a <= 6; a++) {
        for (let b = 1; b <= 6; b++) {
          if (ev.match(a, b)) pairs.push(`(${a},${b})`);
        }
      }
      const nFav = pairs.length;
      const ans = nFav / 36;
      const raw = [nFav - 1, nFav + 1, nFav + 2, nFav - 2, nFav + 3, nFav - 3]
        .filter((k) => k >= 1 && k <= 24)
        .map((k) => k / 36);

      const pg = buildNumChoices(
        ans,
        raw,
        (v) => `$${fracTex(Math.round(v * 36), 36)}$`,
        { allowNeg: false, step: 1 / 36 },
      );

      return {
        id: "P3",
        type: "pg",
        topic: "Peluang Kejadian Tunggal",
        prompt: `Dua buah dadu bermata enam (merah dan biru) dilempar undi bersama-sama satu kali. Peluang munculnya mata dadu yang <strong>${ev.label}</strong> adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Banyak ruang sampel $n(S) = 6 \\times 6 = 36$.</p>` +
          `<p>Pasangan yang memenuhi (${nFav} kejadian): ${pairs.join(", ")}.</p>` +
          `<p>Peluang $= \\frac{${nFav}}{36} = ${fracTex(nFav, 36)}$.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // P4: Frekuensi Harapan (Bola dalam Kotak)
    () => {
      const total = pick([15, 20, 24, 25, 30]);
      const m = randInt(3, Math.floor(total / 2) - 2);
      const b = randInt(3, total - m - 3);
      const h = total - m - b;
      const colors = [
        { name: "merah", cnt: m },
        { name: "biru", cnt: b },
        { name: "hijau", cnt: h },
      ];
      const tgt = pick(colors);
      const isNot = Math.random() < 0.6;
      const mult = randInt(4, 9);
      const N = total * mult;
      const fav = isNot ? total - tgt.cnt : tgt.cnt;
      const ans = fav * mult;
      const comp = (total - fav) * mult;

      const pg = buildNumChoices(
        ans,
        [comp, ans + mult, ans - mult, ans + 10, ans - 10, ans + 2 * mult],
        (v) => `${v} kali`,
        { allowNeg: false, step: mult },
      );

      return {
        id: "P4",
        type: "pg",
        topic: "Frekuensi Harapan",
        prompt: `Sebuah kotak berisi ${m} bola merah, ${b} bola biru, dan ${h} bola hijau. Satu bola diambil secara acak, dicatat warnanya, lalu dikembalikan ke kotak. Jika percobaan dilakukan <strong>${N} kali</strong>, frekuensi harapan terambilnya <strong>${isNot ? "bukan " : ""}bola ${tgt.name}</strong> adalah ...`,
        options: pg.options,
        answer: pg.answer,
        explanation:
          `<p>Total bola $= ${m} + ${b} + ${h} = ${total}$. Banyak kejadian yang diharapkan $= ${fav}$ bola.</p>` +
          `<p>$P = \\frac{${fav}}{${total}} = ${fracTex(fav, total)}$.</p>` +
          `<p>Frekuensi harapan $= ${fracTex(fav, total)} \\times ${N} = ${ans}$ kali.</p>` +
          `<p><strong>Jawaban: ${LETTERS[pg.answer]}.</strong></p>`,
      };
    },

    // P5: MCMA Mean, Median, Modus & Jangkauan (Tabel Distribusi)
    () => {
      const scores = pick([
        [50, 60, 70, 80, 90],
        [60, 70, 80, 90, 100],
        [55, 65, 75, 85, 95],
      ]);
      let freqs = [2, 5, 6, 4, 3];
      for (let tries = 0; tries < 60; tries++) {
        const cand = scores.map(() => randInt(2, 7));
        const maxF = Math.max(...cand);
        if (cand.filter((f) => f === maxF).length !== 1) continue;
        const totN = cand.reduce((acc, f) => acc + f, 0);
        const sumV = cand.reduce((acc, f, i) => acc + f * scores[i], 0);
        if ((sumV * 10) % totN === 0) {
          freqs = cand;
          break;
        }
      }
      const totalN = freqs.reduce((a, b) => a + b, 0);
      const sumV = freqs.reduce((a, f, i) => a + f * scores[i], 0);
      const mean = sumV / totalN;
      const expanded = [];
      scores.forEach((s, i) => {
        for (let c = 0; c < freqs[i]; c++) expanded.push(s);
      });
      const median =
        totalN % 2 === 1
          ? expanded[(totalN - 1) / 2]
          : (expanded[totalN / 2 - 1] + expanded[totalN / 2]) / 2;
      const modus = scores[freqs.indexOf(Math.max(...freqs))];
      const range = scores[4] - scores[0];
      const aboveMean = expanded.filter((v) => v > mean).length;
      const mask = pickTrueMask4();

      const mcma = buildMcma([
        {
          isTrue: mask[0],
          text: `Modus data adalah ${modus} dan mediannya adalah ${fmtDec(mask[0] ? median : median + 10, 1)}.`,
        },
        {
          isTrue: mask[1],
          text: `Rata-rata (mean) nilai kuis tersebut adalah ${fmtDec(mask[1] ? mean : mean + 2.5, 1)}.`,
        },
        {
          isTrue: mask[2],
          text: `Jangkauan (range) data tersebut adalah ${mask[2] ? range : scores[0]}.`,
        },
        {
          isTrue: mask[3],
          text: `Banyak siswa yang memperoleh nilai di atas rata-rata adalah ${mask[3] ? aboveMean : aboveMean + 2} orang.`,
        },
      ]);

      return {
        id: "P5",
        type: "mcma",
        topic: "Mean, Median, Modus & Jangkauan",
        prompt: `Perhatikan tabel distribusi nilai kuis sekelompok siswa berikut. Pilih <strong>semua pernyataan yang benar</strong>!`,
        visual: `
          <table class="stimulus-table" aria-label="Tabel nilai kuis siswa">
            <thead><tr><th>Nilai</th>${scores.map((s) => `<th>${s}</th>`).join("")}</tr></thead>
            <tbody><tr><td><strong>Frekuensi</strong></td>${freqs.map((f) => `<td>${f}</td>`).join("")}</tr></tbody>
          </table>`,
        options: mcma.options,
        answer: mcma.answer,
        explanation:
          `<p>Total siswa $= ${totalN}$ orang.</p>` +
          `<p><strong>Modus:</strong> ${modus} (frekuensi tertinggi ${Math.max(...freqs)}). <strong>Median:</strong> ${fmtDec(median, 1)}.</p>` +
          `<p><strong>Mean:</strong> $\\frac{${fmtInt(sumV)}}{${totalN}} = ${fmtDecTex(mean, 1)}$.</p>` +
          `<p><strong>Jangkauan:</strong> $${scores[4]} - ${scores[0]} = ${range}$. Siswa di atas ${fmtDec(mean, 1)}: <strong>${aboveMean} orang</strong>.</p>`,
      };
    },

    // P6: BS Frekuensi Relatif (Dadu)
    () => {
      const N = pick([40, 50, 100]);
      const base = Math.floor(N / 6);
      const cnt = [base, base, base, base, base, base];
      let rem = N - base * 6;
      for (let i = 0; i < rem; i++) cnt[randInt(0, 5)] += 1;
      for (let k = 0; k < 8; k++) {
        const i = randInt(0, 5);
        const j = randInt(0, 5);
        if (i !== j && cnt[i] >= 4) {
          cnt[i] -= 1;
          cnt[j] += 1;
        }
      }
      const face = randInt(1, 6);
      const frFace = cnt[face - 1] / N;
      const primaCnt = cnt[1] + cnt[2] + cnt[4];
      const frPrima = primaCnt / N;
      const evenCnt = cnt[1] + cnt[3] + cnt[5];
      const frEven = evenCnt / N;
      const thr = 0.45;
      const evenLess = frEven < thr;

      const flags = ensureMixedBool([
        Math.random() < 0.5,
        Math.random() < 0.5,
        Math.random() < 0.5,
      ]);
      const claimLess = flags[2] ? evenLess : !evenLess;

      return {
        id: "P6",
        type: "bs",
        topic: "Frekuensi Relatif Percobaan",
        prompt: `Sebuah dadu bermata enam dilempar sebanyak <strong>${N} kali</strong> dan menghasilkan tabel berikut. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        visual: `
          <table class="stimulus-table" aria-label="Tabel pelemparan dadu">
            <thead><tr><th>Mata Dadu</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th></tr></thead>
            <tbody><tr><td><strong>Muncul</strong></td>${cnt.map((c) => `<td>${c}</td>`).join("")}</tr></tbody>
          </table>`,
        statements: [
          `Frekuensi relatif munculnya mata dadu ${face} adalah ${fmtDec(flags[0] ? frFace : frFace + 0.05, 2)}.`,
          `Frekuensi relatif munculnya mata dadu bilangan prima adalah ${fmtDec(flags[1] ? frPrima : (primaCnt + cnt[0]) / N, 2)}.`,
          `Frekuensi relatif munculnya mata dadu genap ${claimLess ? "lebih kecil" : "lebih besar atau sama"} dari ${fmtDec(thr, 2)}.`,
        ],
        answer: flags,
        explanation:
          `<p><strong>Mata dadu ${face}:</strong> $\\frac{${cnt[face - 1]}}{${N}} = ${fmtDecTex(frFace, 2)}$.</p>` +
          `<p><strong>Prima (2, 3, 5):</strong> $\\frac{${cnt[1]}+${cnt[2]}+${cnt[4]}}{${N}} = \\frac{${primaCnt}}{${N}} = ${fmtDecTex(frPrima, 2)}$ (ingat: 1 bukan bilangan prima).</p>` +
          `<p><strong>Genap (2, 4, 6):</strong> $\\frac{${cnt[1]}+${cnt[3]}+${cnt[5]}}{${N}} = \\frac{${evenCnt}}{${N}} = ${fmtDecTex(frEven, 2)}$.</p>`,
      };
    },

    // P7: BS Literasi Diagram Batang (Dynamic SVG)
    () => {
      const [d3, d4, pct] = pick([
        [20, 40, 100],
        [25, 50, 100],
        [20, 30, 50],
        [30, 45, 50],
        [20, 50, 150],
        [15, 30, 100],
        [15, 45, 200],
        [10, 25, 150],
      ]);
      const pool = [15, 20, 25, 30, 35, 40, 45, 50];
      const d1 = pick(pool);
      const d2 = pick(pool);
      const d5 = pick(pool);
      const vals = [d1, d2, d3, d4, d5];
      const days = ["Sen", "Sel", "Rab", "Kam", "Jum"];
      const barColors = ["#3b82f6", "#2563eb", "#f97316", "#16a34a", "#8b5cf6"];
      const total = vals.reduce((a, b) => a + b, 0);
      const avg = total / 5;

      const wrongPct =
        pct === 100 ? 50 : pct === 50 ? 100 : pct === 150 ? 60 : 67;
      const flags = ensureMixedBool([
        Math.random() < 0.5,
        Math.random() < 0.4,
        Math.random() < 0.55,
      ]);

      let barsSvg = "";
      vals.forEach((v, idx) => {
        const x = 58 + idx * 54;
        const h = v * 2.5;
        const y = 150 - h;
        barsSvg += `<rect x="${x}" y="${y}" width="36" height="${h}" rx="4" fill="${barColors[idx]}"/>`;
        barsSvg += `<text x="${x + 18}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">${v}</text>`;
        barsSvg += `<text x="${x + 18}" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${days[idx]}</text>`;
      });

      return {
        id: "P7",
        type: "bs",
        topic: "Literasi Diagram Batang",
        prompt: `Diagram batang berikut menunjukkan jumlah buku yang terjual di Koperasi Sekolah selama 5 hari. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:`,
        visual: `
          <svg viewBox="0 0 340 185" width="340" height="185" aria-label="Diagram batang penjualan buku">
            <line x1="42" y1="25" x2="325" y2="25" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="42" y1="50" x2="325" y2="50" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="42" y1="75" x2="325" y2="75" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="42" y1="100" x2="325" y2="100" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="42" y1="125" x2="325" y2="125" stroke="#e2e8f0" stroke-width="1"/>
            <line x1="42" y1="20" x2="42" y2="150" stroke="#334155" stroke-width="2"/>
            <line x1="42" y1="150" x2="325" y2="150" stroke="#334155" stroke-width="2"/>
            <text x="34" y="29" text-anchor="end" font-size="11" fill="#475569">50</text>
            <text x="34" y="54" text-anchor="end" font-size="11" fill="#475569">40</text>
            <text x="34" y="79" text-anchor="end" font-size="11" fill="#475569">30</text>
            <text x="34" y="104" text-anchor="end" font-size="11" fill="#475569">20</text>
            <text x="34" y="129" text-anchor="end" font-size="11" fill="#475569">10</text>
            <text x="34" y="154" text-anchor="end" font-size="11" fill="#475569">0</text>
            ${barsSvg}
          </svg>`,
        statements: [
          `Rata-rata penjualan buku per hari adalah ${fmtDec(flags[0] ? avg : avg + 3, 1)} buku.`,
          `Kenaikan penjualan dari hari Rabu ke hari Kamis sebesar ${flags[1] ? pct : wrongPct}%.`,
          `Total buku yang terjual dalam 5 hari tersebut adalah ${flags[2] ? total : total + 15} buku.`,
        ],
        answer: flags,
        explanation:
          `<p><strong>Total:</strong> $${vals.join(" + ")} = ${total}$ buku.</p>` +
          `<p><strong>Rata-rata:</strong> $\\frac{${total}}{5} = ${fmtDecTex(avg, 1)}$ buku/hari.</p>` +
          `<p><strong>Kenaikan Rabu &rarr; Kamis:</strong> $\\frac{${d4} - ${d3}}{${d3}} \\times 100\\% = ${pct}\\%$ (pembaginya selalu nilai awal hari Rabu).</p>`,
      };
    },
  ],
};

// =======================================================
// STATE SESI (Hanya di memori, tidak dikirim ke server)
// =======================================================
const LETTERS = ["A", "B", "C", "D"];
const DEFAULT_TIMER_SEC = 17 * 60 + 30;

const state = {
  domain: "bilangan",
  index: 0,
  showAll: false,
  questions: { bilangan: [], aljabar: [], geometri: [], peluang: [] },
  versions: {}, // { B1: 1, ... }
  answers: {},
  checked: {},
  timerSec: DEFAULT_TIMER_SEC,
  timerId: null,
};

// =======================================================
// GENERATE & REFRESH SOAL
// =======================================================
function generateDomain(dom, avoidPrev = false) {
  const prevList = state.questions[dom] || [];
  state.questions[dom] = GENERATORS[dom].map((genFn, idx) => {
    const oldQ = prevList[idx];
    let newQ = genFn();
    if (avoidPrev && oldQ) {
      for (let t = 0; t < 10; t++) {
        if (
          newQ.prompt !== oldQ.prompt ||
          JSON.stringify(newQ.options || newQ.statements) !==
            JSON.stringify(oldQ.options || oldQ.statements)
        ) {
          break;
        }
        newQ = genFn();
      }
    }
    state.versions[newQ.id] = (state.versions[newQ.id] || 0) + 1;
    delete state.answers[newQ.id];
    delete state.checked[newQ.id];
    return newQ;
  });
}

function regenerateSingleQuestion(dom, idx) {
  const oldQ = state.questions[dom][idx];
  const genFn = GENERATORS[dom][idx];
  let newQ = genFn();
  for (let t = 0; t < 12; t++) {
    if (
      newQ.prompt !== oldQ.prompt ||
      JSON.stringify(newQ.options || newQ.statements) !==
        JSON.stringify(oldQ.options || oldQ.statements)
    ) {
      break;
    }
    newQ = genFn();
  }
  state.questions[dom][idx] = newQ;
  state.versions[newQ.id] = (state.versions[newQ.id] || 1) + 1;
  delete state.answers[newQ.id];
  delete state.checked[newQ.id];
  renderAll();
}

// =======================================================
// INISIALISASI
// =======================================================
document.addEventListener("DOMContentLoaded", () => {
  Object.keys(GENERATORS).forEach((dom) => generateDomain(dom, false));
  loadUserGreeting();
  readFocusParam();
  bindEvents();
  renderAll();
});

function loadUserGreeting() {
  const pill = document.getElementById("userPill");
  if (!pill) return;
  try {
    const raw = localStorage.getItem("mathzone_session");
    if (!raw) return;
    const sess = JSON.parse(raw);
    const nama = sess?.user?.nama || sess?.nama || "";
    if (nama) pill.textContent = nama;
  } catch (_) {}
}

function readFocusParam() {
  const params = new URLSearchParams(window.location.search);
  const fokus = (params.get("fokus") || "").toLowerCase();
  if (GENERATORS[fokus]) state.domain = fokus;
}

function bindEvents() {
  document.querySelectorAll(".domain-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.domain;
      if (!GENERATORS[target] || target === state.domain) return;
      state.domain = target;
      state.index = 0;
      document.getElementById("summaryCard").classList.add("hidden");
      renderAll();
    });
  });

  document.getElementById("toggleViewBtn")?.addEventListener("click", () => {
    state.showAll = !state.showAll;
    renderAll();
  });

  document.getElementById("revealAllBtn")?.addEventListener("click", () => {
    const list = state.questions[state.domain];
    const allChecked = list.every((q) => Boolean(state.checked[q.id]));
    list.forEach((q) => {
      state.checked[q.id] = !allChecked;
    });
    renderAll();
  });

  document.getElementById("clearDomainBtn")?.addEventListener("click", () => {
    const list = state.questions[state.domain];
    list.forEach((q) => {
      delete state.answers[q.id];
      delete state.checked[q.id];
    });
    document.getElementById("summaryCard").classList.add("hidden");
    renderAll();
  });

  // Kompatibel jika HTML masih memakai id lama resetDomainBtn
  const regenHandler = () => {
    generateDomain(state.domain, true);
    state.index = 0;
    document.getElementById("summaryCard").classList.add("hidden");
    renderAll();
  };
  document
    .getElementById("regenDomainBtn")
    ?.addEventListener("click", regenHandler);
  document
    .getElementById("resetDomainBtn")
    ?.addEventListener("click", regenHandler);

  document.getElementById("prevBtn")?.addEventListener("click", () => {
    if (state.index > 0) {
      state.index -= 1;
      renderAll();
      window.scrollTo({ top: 180, behavior: "smooth" });
    }
  });

  document.getElementById("nextBtn")?.addEventListener("click", () => {
    const list = state.questions[state.domain];
    if (state.index < list.length - 1) {
      state.index += 1;
      renderAll();
      window.scrollTo({ top: 180, behavior: "smooth" });
    }
  });

  document.getElementById("showSummaryBtn")?.addEventListener("click", () => {
    renderSummary();
    const card = document.getElementById("summaryCard");
    card.classList.remove("hidden");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  document
    .getElementById("timerToggleBtn")
    ?.addEventListener("click", toggleTimer);
  document
    .getElementById("timerResetBtn")
    ?.addEventListener("click", resetTimer);
}

// =======================================================
// PENILAIAN & CEK JAWABAN
// =======================================================
function isAnswered(q) {
  const ans = state.answers[q.id];
  if (q.type === "pg") return typeof ans === "number";
  if (q.type === "mcma") return Array.isArray(ans) && ans.length > 0;
  if (q.type === "bs") {
    return (
      Array.isArray(ans) &&
      q.statements.every((_, i) => typeof ans[i] === "boolean")
    );
  }
  return false;
}

function isCorrect(q) {
  const ans = state.answers[q.id];
  if (q.type === "pg") return ans === q.answer;
  if (q.type === "mcma") {
    if (!Array.isArray(ans)) return false;
    const a = [...ans].sort((x, y) => x - y);
    const b = [...q.answer].sort((x, y) => x - y);
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  if (q.type === "bs") {
    if (!Array.isArray(ans)) return false;
    return q.answer.every((val, i) => ans[i] === val);
  }
  return false;
}

function getTypeLabel(type) {
  if (type === "pg") return { text: "Pilihan Ganda", cls: "pg" };
  if (type === "mcma") return { text: "PGK (Multi-Jawaban)", cls: "mcma" };
  return { text: "Benar / Salah", cls: "bs" };
}

// =======================================================
// RENDER UTAMA
// =======================================================
function renderAll() {
  document.querySelectorAll(".domain-tab").forEach((btn) => {
    const dom = btn.dataset.domain;
    btn.classList.toggle("active", dom === state.domain);
    const list = state.questions[dom];
    const done = list.filter(
      (q) => isAnswered(q) || state.checked[q.id],
    ).length;
    const el = document.getElementById("prog-" + dom);
    if (el) el.textContent = `${done}/${list.length}`;
  });

  const toggleBtn = document.getElementById("toggleViewBtn");
  toggleBtn.textContent = state.showAll ? "Mode 1 Soal" : "Tampil Semua";
  toggleBtn.classList.toggle("active", state.showAll);

  const list = state.questions[state.domain];
  const allChecked = list.every((q) => Boolean(state.checked[q.id]));
  document.getElementById("revealAllBtn").textContent = allChecked
    ? "Tutup Pembahasan"
    : "Buka Pembahasan";

  renderQuestionNav(list);
  renderQuestions(list);

  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  prevBtn.style.visibility = state.showAll ? "hidden" : "visible";
  nextBtn.style.visibility = state.showAll ? "hidden" : "visible";
  prevBtn.disabled = state.index === 0;
  nextBtn.disabled = state.index === list.length - 1;

  if (!document.getElementById("summaryCard").classList.contains("hidden")) {
    renderSummary();
  }

  renderMath();
}

function renderQuestionNav(list) {
  const nav = document.getElementById("questionNav");
  nav.innerHTML = "";
  list.forEach((q, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "q-pill";
    btn.textContent = idx + 1;

    if (!state.showAll && idx === state.index) btn.classList.add("current");
    if (state.checked[q.id]) {
      btn.classList.add(isCorrect(q) ? "correct" : "wrong");
    } else if (isAnswered(q)) {
      btn.classList.add("answered");
    }

    btn.addEventListener("click", () => {
      state.index = idx;
      if (state.showAll) {
        const card = document.getElementById("card-" + q.id);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        renderAll();
      }
    });
    nav.appendChild(btn);
  });
}

function renderQuestions(list) {
  const container = document.getElementById("questionsContainer");
  container.innerHTML = "";

  const toRender = state.showAll
    ? list.map((q, idx) => ({ q, idx }))
    : [{ q: list[state.index], idx: state.index }];

  toRender.forEach(({ q, idx }) => {
    container.appendChild(buildQuestionCard(q, idx));
  });
}

function buildQuestionCard(q, idx) {
  const card = document.createElement("article");
  card.className = "q-card";
  card.id = "card-" + q.id;

  const badge = getTypeLabel(q.type);
  const checked = Boolean(state.checked[q.id]);
  const answered = isAnswered(q);
  const correct = checked && isCorrect(q);
  const ver = state.versions[q.id] || 1;

  const hintHtml =
    q.type === "mcma"
      ? `<div class="q-hint">Petunjuk: Bisa memilih lebih dari satu jawaban benar.</div>`
      : q.type === "bs"
        ? `<div class="q-hint">Petunjuk: Pilih Benar atau Salah pada setiap baris pernyataan.</div>`
        : "";

  const visualHtml = q.visual ? `<div class="q-visual">${q.visual}</div>` : "";

  card.innerHTML = `
    <div class="q-meta">
      <span class="q-number">Soal ${idx + 1}</span>
      <span class="q-type ${badge.cls}">${badge.text}</span>
      <span class="q-topic">${q.topic}</span>
      <span class="q-version">Versi #${ver}</span>
    </div>
    <p class="q-prompt">${q.prompt}</p>
    ${hintHtml}
    ${visualHtml}
    <div class="q-input-area"></div>
    <div class="q-actions">
      <button type="button" class="btn-check">${checked ? "Sembunyikan Pembahasan" : "Cek Jawaban & Pembahasan"}</button>
      <button type="button" class="btn-clear">Reset Soal</button>
      <button type="button" class="btn-regen">&#8635; Acak Angka</button>
      ${
        checked
          ? `<span class="status-badge ${correct ? "ok" : "bad"}">${
              answered
                ? correct
                  ? "&#10003; Tepat!"
                  : "&#10007; Perlu Dicek"
                : "Pembahasan Terbuka"
            }</span>`
          : ""
      }
    </div>
    ${
      checked
        ? `<div class="explanation-box ${answered ? (correct ? "ok" : "bad") : ""}">
            <div class="explanation-title">Pembahasan &amp; Panduan</div>
            <div class="explanation-body">${q.explanation}</div>
          </div>`
        : ""
    }
  `;

  const inputArea = card.querySelector(".q-input-area");
  if (q.type === "pg") inputArea.appendChild(buildPgOptions(q, checked));
  else if (q.type === "mcma")
    inputArea.appendChild(buildMcmaOptions(q, checked));
  else if (q.type === "bs") inputArea.appendChild(buildBsTable(q, checked));

  card.querySelector(".btn-check").addEventListener("click", () => {
    state.checked[q.id] = !state.checked[q.id];
    renderAll();
  });

  card.querySelector(".btn-clear").addEventListener("click", () => {
    delete state.answers[q.id];
    delete state.checked[q.id];
    renderAll();
  });

  card.querySelector(".btn-regen").addEventListener("click", () => {
    regenerateSingleQuestion(state.domain, idx);
  });

  return card;
}

function buildPgOptions(q, checked) {
  const wrap = document.createElement("div");
  wrap.className = "options-list";
  const selected = state.answers[q.id];

  q.options.forEach((optText, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-item";

    let tagHtml = "";
    if (!checked && selected === i) {
      btn.classList.add("selected");
    } else if (checked) {
      if (i === q.answer) {
        btn.classList.add("correct");
        tagHtml = `<span class="opt-tag ok">Kunci</span>`;
      } else if (selected === i && i !== q.answer) {
        btn.classList.add("wrong");
        tagHtml = `<span class="opt-tag bad">Pilihanmu</span>`;
      }
    }

    btn.innerHTML = `
      <span class="opt-key">${LETTERS[i]}</span>
      <span class="opt-text">${optText}</span>
      ${tagHtml}
    `;

    btn.addEventListener("click", () => {
      state.answers[q.id] = i;
      state.checked[q.id] = false;
      renderAll();
    });
    wrap.appendChild(btn);
  });

  return wrap;
}

function buildMcmaOptions(q, checked) {
  const wrap = document.createElement("div");
  wrap.className = "options-list";
  const selected = Array.isArray(state.answers[q.id])
    ? state.answers[q.id]
    : [];

  q.options.forEach((optText, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-item";
    const isPicked = selected.includes(i);
    const isKey = q.answer.includes(i);

    let tagHtml = "";
    if (!checked && isPicked) {
      btn.classList.add("selected");
    } else if (checked) {
      if (isPicked && isKey) {
        btn.classList.add("correct");
        tagHtml = `<span class="opt-tag ok">Benar</span>`;
      } else if (isPicked && !isKey) {
        btn.classList.add("wrong");
        tagHtml = `<span class="opt-tag bad">Salah</span>`;
      } else if (!isPicked && isKey) {
        btn.classList.add("missed");
        tagHtml = `<span class="opt-tag miss">Terlewat</span>`;
      }
    }

    btn.innerHTML = `
      <span class="opt-key">${isPicked ? "&#10003;" : LETTERS[i]}</span>
      <span class="opt-text">${optText}</span>
      ${tagHtml}
    `;

    btn.addEventListener("click", () => {
      const current = Array.isArray(state.answers[q.id])
        ? [...state.answers[q.id]]
        : [];
      const pos = current.indexOf(i);
      if (pos >= 0) current.splice(pos, 1);
      else current.push(i);
      state.answers[q.id] = current;
      state.checked[q.id] = false;
      renderAll();
    });
    wrap.appendChild(btn);
  });

  return wrap;
}

function buildBsTable(q, checked) {
  const wrap = document.createElement("div");
  wrap.className = "bs-table-wrap";
  const current = Array.isArray(state.answers[q.id])
    ? state.answers[q.id]
    : q.statements.map(() => null);

  const rowsHtml = q.statements
    .map((stmt, i) => {
      const val = current[i];
      const key = q.answer[i];
      let rowCls = "bs-row";
      let keyNote = "";
      let bCls = "bs-btn";
      let sCls = "bs-btn";

      if (!checked) {
        if (val === true) bCls += " selected";
        if (val === false) sCls += " selected";
      } else {
        if (val === key) {
          rowCls += " row-ok";
          if (key === true) bCls += " ans-ok";
          else sCls += " ans-ok";
        } else {
          rowCls += " row-bad";
          if (val === true) bCls += " ans-bad";
          if (val === false) sCls += " ans-bad";
          keyNote = `<div class="bs-key-note">Kunci: ${key ? "Benar" : "Salah"}</div>`;
        }
      }

      return `
        <tr class="${rowCls}">
          <td>${i + 1}. ${stmt}${keyNote}</td>
          <td class="center"><button type="button" class="${bCls}" data-row="${i}" data-val="true">Benar</button></td>
          <td class="center"><button type="button" class="${sCls}" data-row="${i}" data-val="false">Salah</button></td>
        </tr>
      `;
    })
    .join("");

  wrap.innerHTML = `
    <table class="bs-table">
      <thead>
        <tr>
          <th>Pernyataan</th>
          <th class="center">Benar</th>
          <th class="center">Salah</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  wrap.querySelectorAll(".bs-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = Number(btn.dataset.row);
      const v = btn.dataset.val === "true";
      const next = Array.isArray(state.answers[q.id])
        ? [...state.answers[q.id]]
        : q.statements.map(() => null);
      next[r] = v;
      state.answers[q.id] = next;
      state.checked[q.id] = false;
      renderAll();
    });
  });

  return wrap;
}

// =======================================================
// RINGKASAN SESI (Hanya Tampilan Lokal)
// =======================================================
function renderSummary() {
  const card = document.getElementById("summaryCard");
  const list = state.questions[state.domain];
  const domainLabel = DOMAIN_META[state.domain].label;

  let benar = 0;
  list.forEach((q) => {
    if (isCorrect(q)) benar += 1;
  });

  const skor = Math.round((benar / list.length) * 100);
  let pred = { label: "Kurang", cls: "pred-kurang" };
  if (skor >= 95) pred = { label: "Istimewa", cls: "pred-istimewa" };
  else if (skor >= 56.67) pred = { label: "Baik", cls: "pred-baik" };
  else if (skor >= 33.33) pred = { label: "Memadai", cls: "pred-memadai" };

  const cellsHtml = list
    .map((q, i) => {
      const ans = isAnswered(q);
      const ok = isCorrect(q);
      const cls = !ans ? "wait" : ok ? "ok" : "bad";
      const text = !ans ? "Belum dijawab" : ok ? "Benar" : "Salah";
      return `<button type="button" class="summary-cell ${cls}" data-idx="${i}">No. ${i + 1}<br/><span>${text}</span></button>`;
    })
    .join("");

  card.innerHTML = `
    <div class="summary-header">
      <div>
        <div style="font-size:0.8rem;font-weight:800;color:#475569;text-transform:uppercase;">
          Ringkasan Latihan &middot; ${domainLabel}
        </div>
        <div class="summary-score">${skor} <span style="font-size:1rem;color:#64748b;font-weight:600;">(${benar}/${list.length} tepat)</span></div>
        <span class="summary-predikat ${pred.cls}">Kategori Latihan: ${pred.label}</span>
      </div>
      <div class="summary-actions">
        <button type="button" class="btn-check" id="summaryCheckAllBtn">Tampilkan Semua Pembahasan</button>
        <button type="button" class="btn-regen" id="summaryRegenBtn">&#8635; Acak Angka Baru</button>
      </div>
    </div>
    <p class="summary-note">
      Nilai sesi ini <strong>tidak disimpan ke server</strong>. Klik salah satu kotak nomor untuk langsung kembali membahas soal tersebut.
    </p>
    <div class="summary-grid">${cellsHtml}</div>
  `;

  card.querySelector("#summaryCheckAllBtn").addEventListener("click", () => {
    list.forEach((q) => {
      state.checked[q.id] = true;
    });
    state.showAll = true;
    renderAll();
    document
      .getElementById("questionsContainer")
      .scrollIntoView({ behavior: "smooth" });
  });

  card.querySelector("#summaryRegenBtn").addEventListener("click", () => {
    generateDomain(state.domain, true);
    state.index = 0;
    card.classList.add("hidden");
    renderAll();
    window.scrollTo({ top: 140, behavior: "smooth" });
  });

  card.querySelectorAll(".summary-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      const idx = Number(cell.dataset.idx);
      state.index = idx;
      state.checked[list[idx].id] = true;
      state.showAll = false;
      renderAll();
      document
        .getElementById("card-" + list[idx].id)
        .scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

// =======================================================
// TIMER OPSIONAL
// =======================================================
function toggleTimer() {
  const btn = document.getElementById("timerToggleBtn");
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
    btn.textContent = "Lanjut";
    return;
  }
  if (state.timerSec <= 0) state.timerSec = DEFAULT_TIMER_SEC;
  btn.textContent = "Jeda";
  state.timerId = setInterval(() => {
    state.timerSec -= 1;
    updateTimerDisplay();
    if (state.timerSec <= 0) {
      clearInterval(state.timerId);
      state.timerId = null;
      btn.textContent = "Mulai";
    }
  }, 1000);
}

function resetTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
  state.timerSec = DEFAULT_TIMER_SEC;
  document.getElementById("timerToggleBtn").textContent = "Mulai";
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const el = document.getElementById("timerDisplay");
  const m = Math.floor(Math.max(0, state.timerSec) / 60);
  const s = Math.max(0, state.timerSec) % 60;
  el.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  el.classList.toggle("warning", state.timerSec > 0 && state.timerSec <= 180);
  el.classList.toggle("expired", state.timerSec <= 0);
}

// =======================================================
// RENDER RUMUS (KaTeX)
// =======================================================
function renderMath() {
  const run = () => {
    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
        ],
        throwOnError: false,
      });
    }
  };
  if (typeof window.renderMathInElement === "function") run();
  else setTimeout(run, 250);
}
