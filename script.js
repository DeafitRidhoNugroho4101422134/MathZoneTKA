// =======================================================
// KONFIGURASI UTAMA
// =======================================================
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby97jJCSdu9C_I8UyF0KZswQGox16U-9s-e3yq2IpPKdvX6wwDlemlUDLQkHkcZoylV/exec";
const REDIRECT_AFTER_LOGIN = "menu.html"; // Halaman daftar materi (terpisah)

const SESSION_KEY = "mathzone_session";
const LEGACY_NAME_KEY = "mathzone_asas1_siswa";
const REQUEST_TIMEOUT_MS = 9000;

document.addEventListener("DOMContentLoaded", () => {
  pasangEvent();
  cekPesanRedirect();
  cekSesiAktif();
});

function pasangEvent() {
  const form = document.getElementById("loginForm");
  const toggleBtn = document.getElementById("togglePass");
  const passInput = document.getElementById("inputPass");
  const namaInput = document.getElementById("inputNama");

  form.addEventListener("submit", handleLogin);

  toggleBtn.addEventListener("click", () => {
    const tampil = passInput.type === "password";
    passInput.type = tampil ? "text" : "password";
    document.getElementById("iconEyeOpen").hidden = tampil;
    document.getElementById("iconEyeClosed").hidden = !tampil;
    toggleBtn.setAttribute("aria-pressed", String(tampil));
    toggleBtn.setAttribute(
      "aria-label",
      tampil ? "Sembunyikan password" : "Tampilkan password",
    );
    passInput.focus();
  });

  // Bersihkan tanda error saat murid mulai mengetik ulang
  [namaInput, passInput].forEach((input) => {
    input.addEventListener("input", () => {
      input.classList.remove("invalid");
      if (!document.getElementById("alertBox").classList.contains("success")) {
        sembunyikanAlert();
      }
    });
  });
}

// =======================================================
// CEK ALASAN REDIRECT & SESI AKTIF
// =======================================================
function cekPesanRedirect() {
  const params = new URLSearchParams(window.location.search);
  const reason = params.get("reason");

  if (reason === "expired") {
    tampilkanAlert(
      "Sesi berakhir atau akun dipakai di perangkat lain. Silakan masuk lagi.",
      "warn",
    );
  } else if (reason === "required") {
    tampilkanAlert("Silakan masuk dulu untuk membuka materi.", "warn");
  } else if (reason === "logout") {
    tampilkanAlert("Kamu sudah keluar dengan aman.", "success");
  }
}

async function cekSesiAktif() {
  const sesi = ambilSesi();
  if (!sesi || !isUrlSiap()) return;

  try {
    const res = await kirimPost({
      action: "verify_session",
      siswa_id: sesi.siswa_id,
      token: sesi.token,
    });

    if (res && res.ok) {
      window.location.replace(REDIRECT_AFTER_LOGIN);
    } else {
      hapusSesi();
      if (res && res.reason === "replaced") {
        tampilkanAlert(
          "Akun ini baru saja dipakai di perangkat lain. Silakan masuk ulang.",
          "warn",
        );
      } else if (res && res.reason === "inactive") {
        tampilkanAlert("Akunmu sedang dinonaktifkan oleh tutor.", "error");
      }
    }
  } catch {
    // Jika offline saat auto-check, tetap tampilkan form login dengan tenang
  }
}

// =======================================================
// PROSES LOGIN (NAMA + PASSWORD)
// =======================================================
async function handleLogin(e) {
  e.preventDefault();

  const namaInput = document.getElementById("inputNama");
  const passInput = document.getElementById("inputPass");
  const nama = namaInput.value.trim().replace(/\s+/g, " ");
  const password = passInput.value.trim();

  if (!nama) {
    namaInput.classList.add("invalid");
    namaInput.focus();
    goyangKartu();
    tampilkanAlert("Isi namamu terlebih dahulu.", "error");
    return;
  }

  if (!password) {
    passInput.classList.add("invalid");
    passInput.focus();
    goyangKartu();
    tampilkanAlert("Isi password terlebih dahulu.", "error");
    return;
  }

  if (!isUrlSiap()) {
    goyangKartu();
    tampilkanAlert(
      "Koneksi server belum diatur. Isi APPS_SCRIPT_URL di script.js.",
      "warn",
    );
    return;
  }

  setLoading(true);
  sembunyikanAlert();

  try {
    const res = await kirimPost({
      action: "login",
      nama,
      password,
      device: deteksiPerangkatSingkat(),
    });

    if (!res || !res.ok) {
      setLoading(false);
      goyangKartu();

      const kode = res && res.code;
      if (kode === "inactive") {
        tampilkanAlert(
          "Akunmu belum aktif atau dinonaktifkan. Hubungi tutor.",
          "error",
        );
      } else {
        passInput.classList.add("invalid");
        passInput.value = "";
        passInput.focus();
        tampilkanAlert("Nama atau password tidak cocok.", "error");
      }
      return;
    }

    // Simpan sesi terverifikasi
    simpanSesi({
      siswa_id: res.user.siswa_id,
      nama: res.user.nama,
      kelas: res.user.kelas || "",
      token: res.token,
      loginAt: Date.now(),
    });

    // Animasi transisi mulus sebelum pindah ke menu.html
    setSukses(res.user.nama);
    setTimeout(() => {
      document.getElementById("loginCard").classList.add("leaving");
    }, 520);
    setTimeout(() => {
      window.location.href = REDIRECT_AFTER_LOGIN;
    }, 860);
  } catch (err) {
    setLoading(false);
    goyangKartu();
    tampilkanAlert(
      err && err.name === "AbortError"
        ? "Koneksi ke server terlalu lama. Coba tekan Masuk lagi."
        : "Gagal terhubung ke server. Cek koneksi internetmu.",
      "error",
    );
  }
}

// =======================================================
// KOMUNIKASI APPS SCRIPT
// =======================================================
function isUrlSiap() {
  return (
    typeof APPS_SCRIPT_URL === "string" &&
    APPS_SCRIPT_URL.startsWith("https://script.google.com/")
  );
}

async function kirimPost(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    // Gunakan text/plain agar terhindar dari CORS preflight OPTIONS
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

// =======================================================
// HELPER SESI & UI
// =======================================================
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

function simpanSesi(sesi) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(sesi));
  localStorage.setItem(LEGACY_NAME_KEY, sesi.nama);
}

function hapusSesi() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LEGACY_NAME_KEY);
}

function deteksiPerangkatSingkat() {
  const ua = navigator.userAgent || "";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iPhone/iPad";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac/i.test(ua)) return "Mac";
  return "Browser";
}

function setLoading(loading) {
  const btn = document.getElementById("btnSubmit");
  const text = document.getElementById("btnText");
  const spin = document.getElementById("btnSpinner");
  const nama = document.getElementById("inputNama");
  const pass = document.getElementById("inputPass");

  btn.disabled = loading;
  btn.classList.remove("btn-ok");
  nama.disabled = loading;
  pass.disabled = loading;
  text.textContent = loading ? "Memeriksa..." : "Masuk →";
  spin.hidden = !loading;
}

function setSukses(nama) {
  const btn = document.getElementById("btnSubmit");
  const text = document.getElementById("btnText");
  const spin = document.getElementById("btnSpinner");

  btn.classList.add("btn-ok");
  spin.hidden = true;
  text.textContent = "Berhasil ✓";
  tampilkanAlert(`Halo, ${nama}! Mengalihkan ke materi...`, "success");
}

function tampilkanAlert(pesan, tipe = "error") {
  const box = document.getElementById("alertBox");
  box.textContent = pesan;
  box.className = `alert-box ${tipe}`;
  box.hidden = false;
}

function sembunyikanAlert() {
  const box = document.getElementById("alertBox");
  box.hidden = true;
  box.className = "alert-box";
}

function goyangKartu() {
  const card = document.getElementById("loginCard");
  card.classList.remove("shake");
  void card.offsetWidth;
  card.classList.add("shake");
}
