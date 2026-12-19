// =======================================================
// KONFIGURASI GOOGLE APPS SCRIPT (SAMAKAN DENGAN script.js)
// =======================================================
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby97jJCSdu9C_I8UyF0KZswQGox16U-9s-e3yq2IpPKdvX6wwDlemlUDLQkHkcZoylV/exec";

const SESSION_KEY = "mathzone_session";
const LEGACY_NAME_KEY = "mathzone_asas1_siswa";
const REQUEST_TIMEOUT_MS = 8000;
let toastTimer = null;

// =======================================================
// INISIALISASI
// =======================================================
document.addEventListener("DOMContentLoaded", () => {
  const sesi = ambilSesi();
  if (!sesi) {
    window.location.replace("index.html?reason=required");
    return;
  }

  tampilkanIdentitas(sesi);
  pasangEventListener();
  verifikasiSesiServer(sesi);
});

// Reset status tombol kartu saat murid menekan tombol Back dari halaman materi
window.addEventListener("pageshow", () => {
  document.querySelectorAll(".materi-card").forEach((card) => {
    card.classList.remove("opening");
    const cta = card.querySelector(".card-cta");
    if (cta) cta.textContent = "Buka →";
  });

  const sesi = ambilSesi();
  if (sesi) verifikasiSesiServer(sesi, { silent: true });
});

function pasangEventListener() {
  document.getElementById("btnLogout").addEventListener("click", handleLogout);

  document.querySelectorAll(".materi-card").forEach((card) => {
    card.addEventListener("click", (e) => handleBukaMateri(e, card));
  });
}

// =======================================================
// SESI & IDENTITAS MURID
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

function hapusSesi() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_NAME_KEY);
}

function tampilkanIdentitas(sesi) {
  const nama = sesi.nama || "Murid";
  const kelas = (sesi.kelas || "").trim();

  document.getElementById("studentAvatar").textContent = nama
    .charAt(0)
    .toUpperCase();
  document.getElementById("studentNameText").textContent = nama;
  document.getElementById("greetingName").textContent = nama;

  const classTag = document.getElementById("studentClassTag");
  if (kelas) {
    classTag.textContent = kelas;
    classTag.hidden = false;
  } else {
    classTag.hidden = true;
  }
}

async function verifikasiSesiServer(sesi, { silent = false } = {}) {
  if (!isUrlSiap()) {
    setSyncState("offline", "Mode Lokal");
    return;
  }

  if (!silent) setSyncState("checking", "Cek sesi...");

  try {
    const res = await kirimPost({
      action: "verify_session",
      siswa_id: sesi.siswa_id,
      token: sesi.token,
    });

    if (!res || !res.ok) {
      hapusSesi();
      window.location.replace("index.html?reason=expired");
      return;
    }

    // Perbarui nama/kelas jika tutor baru mengubahnya di Google Sheets
    if (res.user) {
      const sesiBaru = {
        ...sesi,
        nama: res.user.nama || sesi.nama,
        kelas: res.user.kelas !== undefined ? res.user.kelas : sesi.kelas,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(sesiBaru));
      localStorage.setItem(LEGACY_NAME_KEY, sesiBaru.nama);
      tampilkanIdentitas(sesiBaru);
    }

    setSyncState("online", "Aktif");
  } catch {
    // Jika koneksi sedang putus sementara, jangan paksa keluar agar tidak mengganggu belajar
    setSyncState("offline", "Offline");
  }
}

// =======================================================
// BUKA MATERI & LOG AKTIVITAS
// =======================================================
async function handleBukaMateri(e, card) {
  e.preventDefault();

  const sesi = ambilSesi();
  if (!sesi) {
    window.location.replace("index.html?reason=required");
    return;
  }

  const targetUrl = card.getAttribute("href");
  const materi = card.dataset.materi;
  const label = card.dataset.label;

  card.classList.add("opening");
  const cta = card.querySelector(".card-cta");
  if (cta) cta.textContent = "Membuka...";

  if (isUrlSiap()) {
    const kirimLog = fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "open_materi",
        siswa_id: sesi.siswa_id,
        token: sesi.token,
        materi,
        label,
      }),
      keepalive: true,
      redirect: "follow",
    }).catch(() => {});

    // Batasi tunggu log maks. 400 ms agar perpindahan halaman tetap mulus
    await Promise.race([
      kirimLog,
      new Promise((resolve) => setTimeout(resolve, 400)),
    ]);
  }

  window.location.href = targetUrl;
}

// =======================================================
// LOGOUT AMAN
// =======================================================
async function handleLogout() {
  const btn = document.getElementById("btnLogout");
  const label = document.getElementById("logoutLabel");
  const sesi = ambilSesi();

  btn.disabled = true;
  if (label) label.textContent = "Keluar...";

  if (sesi && isUrlSiap()) {
    try {
      await Promise.race([
        kirimPost({
          action: "logout",
          siswa_id: sesi.siswa_id,
          token: sesi.token,
        }),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Tetap lanjut keluar meskipun sedang offline
    }
  }

  hapusSesi();
  window.location.replace("index.html?reason=logout");
}

// =======================================================
// HELPER JARINGAN & UI
// =======================================================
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

function setSyncState(mode, teks) {
  const el = document.getElementById("syncStatus");
  el.classList.remove("checking", "online", "offline");
  el.classList.add(mode);
  document.getElementById("syncText").textContent = teks;
}

function tampilkanToast(pesan, tipe = "") {
  const toast = document.getElementById("toast");
  toast.textContent = pesan;
  toast.className = "toast";
  if (tipe === "error") toast.classList.add("toast-error");
  toast.hidden = false;

  requestAnimationFrame(() => toast.classList.add("show"));

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => {
      toast.hidden = true;
    }, 280);
  }, 2800);
}
