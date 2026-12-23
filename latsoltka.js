// =======================================================
// MATHZONE - LATIHAN SOAL TKA (Mode Terbimbing, Tanpa DB)
// 4 Domain x 7 Soal = 28 Soal (PG, PGK MCMA, Benar/Salah)
// =======================================================

const DOMAIN_META = {
  bilangan: { label: "Bilangan" },
  aljabar: { label: "Aljabar" },
  geometri: { label: "Geometri dan Pengukuran" },
  peluang: { label: "Data dan Peluang" },
};

const BANK_SOAL = {
  // =====================================================
  // 1. BILANGAN (7 SOAL)
  // =====================================================
  bilangan: [
    {
      id: "B1",
      type: "pg",
      topic: "Operasi Bilangan Bulat & Pecahan",
      prompt:
        "Suhu di dalam sebuah <em>freezer</em> mula-mula $-18^\\circ\\text{C}$. Ketika listrik padam selama $1\\frac{1}{2}$ jam, suhu naik $2^\\circ\\text{C}$ setiap 15 menit. Saat listrik kembali menyala, suhu langsung turun sebesar $5^\\circ\\text{C}$. Suhu akhir di dalam <em>freezer</em> tersebut adalah ...",
      options: [
        "$-1^\\circ\\text{C}$",
        "$-6^\\circ\\text{C}$",
        "$-11^\\circ\\text{C}$",
        "$-15^\\circ\\text{C}$",
      ],
      answer: 2,
      explanation:
        "<p><strong>Langkah 1:</strong> Ubah lama padam ke menit: $1\\frac{1}{2}\\text{ jam} = 90\\text{ menit}$.</p>" +
        "<p><strong>Langkah 2:</strong> Banyak kenaikan suhu $= \\frac{90}{15} = 6$ kali, sehingga total kenaikan $= 6 \\times 2^\\circ\\text{C} = 12^\\circ\\text{C}$.</p>" +
        "<p><strong>Langkah 3:</strong> Suhu akhir $= -18 + 12 - 5 = -11^\\circ\\text{C}$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "B2",
      type: "pg",
      topic: "Pecahan & Persen",
      prompt:
        "Pak Budi menerima gaji bulanan sebesar Rp6.000.000,00. Sebanyak $\\frac{2}{5}$ bagian dipakai untuk kebutuhan rumah tangga, $25\\%$ untuk biaya sekolah anak, dan $\\frac{1}{6}$ bagian ditabung. Sisanya disisihkan untuk dana darurat. Besar uang dana darurat Pak Budi adalah ...",
      options: [
        "Rp900.000,00",
        "Rp1.000.000,00",
        "Rp1.100.000,00",
        "Rp1.200.000,00",
      ],
      answer: 2,
      explanation:
        "<p>Rumah tangga: $\\frac{2}{5} \\times 6.000.000 = \\text{Rp2.400.000,00}$.</p>" +
        "<p>Biaya sekolah: $25\\% \\times 6.000.000 = \\text{Rp1.500.000,00}$.</p>" +
        "<p>Tabungan: $\\frac{1}{6} \\times 6.000.000 = \\text{Rp1.000.000,00}$.</p>" +
        "<p>Dana darurat $= 6.000.000 - (2.400.000 + 1.500.000 + 1.000.000) = \\text{Rp1.100.000,00}$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "B3",
      type: "pg",
      topic: "Bilangan Berpangkat (Eksponen)",
      prompt:
        "Nilai dari bentuk pangkat berikut adalah ... $$\\frac{8^{\\frac{2}{3}} \\times 27^{\\frac{1}{3}}}{9^{\\frac{1}{2}} \\times 2^{-1}}$$",
      options: ["$2$", "$4$", "$8$", "$16$"],
      answer: 2,
      explanation:
        "<p>Ubah setiap basis ke bilangan berpangkat:</p>" +
        "<p>$$\\frac{(2^3)^{\\frac{2}{3}} \\times (3^3)^{\\frac{1}{3}}}{(3^2)^{\\frac{1}{2}} \\times 2^{-1}} = \\frac{2^2 \\times 3}{3 \\times \\frac{1}{2}} = \\frac{12}{\\frac{3}{2}} = 12 \\times \\frac{2}{3} = 8$$</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "B4",
      type: "pg",
      topic: "Perbandingan Berbalik Nilai",
      prompt:
        "Sebuah proyek perbaikan jalan direncanakan selesai dalam 24 hari oleh 15 pekerja. Setelah bekerja selama 8 hari, proyek terhenti 4 hari karena hujan lebat. Agar proyek tetap selesai tepat waktu sesuai rencana awal, <strong>banyak pekerja tambahan</strong> yang diperlukan adalah ...",
      options: ["5 orang", "8 orang", "10 orang", "20 orang"],
      answer: 0,
      explanation:
        "<p>Total beban kerja $= 24 \\times 15 = 360$ hari-orang.</p>" +
        "<p>Sudah selesai $= 8 \\times 15 = 120$ hari-orang $\\rightarrow$ sisa beban $= 240$ hari-orang.</p>" +
        "<p>Sisa waktu $= 24 - 8 - 4 = 12$ hari.</p>" +
        "<p>Pekerja dibutuhkan $= \\frac{240}{12} = 20$ orang $\\rightarrow$ tambahan $= 20 - 15 = 5$ orang. (Opsi D adalah jebakan total pekerja).</p>" +
        "<p><strong>Jawaban: A.</strong></p>",
    },
    {
      id: "B5",
      type: "mcma",
      topic: "Faktorisasi Prima, FPB & KPK",
      prompt:
        "Panitia bakti sosial menyiapkan <strong>48 paket beras</strong>, <strong>72 botol minyak</strong>, dan <strong>120 bungkus mi instan</strong> untuk dibagi rata ke sebanyak-banyaknya keluarga dengan isi tiap paket sama. Sementara itu, lampu posko A menyala setiap 12 detik dan lampu posko B setiap 18 detik, lalu menyala bersamaan pukul 19.00.00. Pilih <strong>semua pernyataan yang benar</strong>!",
      options: [
        "Banyak keluarga terbanyak yang menerima paket adalah 24 keluarga.",
        "Setiap keluarga menerima 3 paket beras dan 2 botol minyak.",
        "Total seluruh barang yang diterima setiap keluarga adalah 10 buah.",
        "Kedua lampu posko menyala bersamaan kembali pada pukul 19.00.36.",
      ],
      answer: [0, 2, 3],
      explanation:
        "<p><strong>FPB (48, 72, 120):</strong> $48 = 2^4 \\times 3$, $72 = 2^3 \\times 3^2$, $120 = 2^3 \\times 3 \\times 5$ $\\implies \\text{FPB} = 2^3 \\times 3 = 24$ keluarga (<strong>A benar</strong>).</p>" +
        "<p>Isi per keluarga: beras $= 48/24 = 2$, minyak $= 72/24 = 3$, mi instan $= 120/24 = 5$ (<strong>B salah</strong> karena terbalik). Total barang $= 2 + 3 + 5 = 10$ buah (<strong>C benar</strong>).</p>" +
        "<p><strong>KPK (12, 18):</strong> $12 = 2^2 \\times 3$, $18 = 2 \\times 3^2$ $\\implies \\text{KPK} = 36$ detik. Bersama lagi pukul 19.00.36 (<strong>D benar</strong>).</p>",
    },
    {
      id: "B6",
      type: "bs",
      topic: "Aritmetika Sosial (Diskon Bertingkat)",
      prompt:
        "Sebuah toko buku menjual paket latihan seharga Rp200.000,00 dengan promo <strong>&ldquo;Diskon 20% + 10%&rdquo;</strong> (dipotong 20% dahulu, lalu sisanya dipotong lagi 10%). Tentukan <strong>Benar</strong> atau <strong>Salah</strong> untuk setiap pernyataan berikut:",
      statements: [
        "Total diskon yang diterima pembeli sama dengan 30% dari harga awal.",
        "Harga akhir yang harus dibayar pembeli adalah Rp144.000,00.",
        "Besar potongan harga pada diskon tahap kedua adalah Rp16.000,00.",
      ],
      answer: [false, true, true],
      explanation:
        "<p><strong>Pernyataan 1 (Salah):</strong> Diskon tahap 1 $= 20\\% \\times 200.000 = \\text{Rp40.000,00}$ (sisa Rp160.000,00). Diskon tahap 2 $= 10\\% \\times 160.000 = \\text{Rp16.000,00}$. Total diskon $= \\text{Rp56.000,00} = 28\\%$, bukan $30\\%$.</p>" +
        "<p><strong>Pernyataan 2 (Benar):</strong> Harga akhir $= 160.000 - 16.000 = \\text{Rp144.000,00}$.</p>" +
        "<p><strong>Pernyataan 3 (Benar):</strong> Potongan tahap kedua $= 10\\% \\times 160.000 = \\text{Rp16.000,00}$.</p>",
    },
    {
      id: "B7",
      type: "bs",
      topic: "Bentuk Akar, Estimasi & Notasi Ilmiah",
      prompt:
        "Sebuah kebun berbentuk persegi panjang berukuran panjang $\\sqrt{75}\\text{ m}$ dan lebar $\\sqrt{48}\\text{ m}$. Pada soal sains terpisah, jarak dua planet adalah $4{,}5 \\times 10^8\\text{ km}$ dan kecepatan cahaya $3 \\times 10^5\\text{ km/detik}$. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
      statements: [
        "Luas kebun tersebut tepat $60\\text{ m}^2$.",
        "Keliling kebun tersebut lebih pendek dari $30\\text{ m}$.",
        "Waktu tempuh cahaya untuk jarak tersebut adalah 25 menit.",
      ],
      answer: [true, false, true],
      explanation:
        "<p>Sederhanakan akar: $p = 5\\sqrt{3}\\text{ m}$ dan $l = 4\\sqrt{3}\\text{ m}$.</p>" +
        "<p><strong>Pernyataan 1 (Benar):</strong> $L = 5\\sqrt{3} \\times 4\\sqrt{3} = 20 \\times 3 = 60\\text{ m}^2$.</p>" +
        "<p><strong>Pernyataan 2 (Salah):</strong> $K = 2(5\\sqrt{3}+4\\sqrt{3}) = 18\\sqrt{3}\\text{ m}$. Dengan estimasi $\\sqrt{3} \\approx 1{,}73$, maka $K \\approx 31{,}14\\text{ m} > 30\\text{ m}$.</p>" +
        "<p><strong>Pernyataan 3 (Benar):</strong> $t = \\frac{4{,}5 \\times 10^8}{3 \\times 10^5} = 1{,}5 \\times 10^3 = 1.500\\text{ detik} = \\frac{1.500}{60} = 25\\text{ menit}$.</p>",
    },
  ],

  // =====================================================
  // 2. ALJABAR (7 SOAL)
  // =====================================================
  aljabar: [
    {
      id: "A1",
      type: "pg",
      topic: "Bentuk Aljabar & PLSV",
      prompt:
        "Sebuah persegi panjang memiliki panjang $(3x + 2)\\text{ cm}$ dan lebar $(x + 4)\\text{ cm}$. Jika kelilingnya $52\\text{ cm}$, luas persegi panjang tersebut adalah ...",
      options: [
        "$85\\text{ cm}^2$",
        "$120\\text{ cm}^2$",
        "$153\\text{ cm}^2$",
        "$180\\text{ cm}^2$",
      ],
      answer: 2,
      explanation:
        "<p>$K = 2(p + l) = 2((3x+2) + (x+4)) = 2(4x+6) = 8x + 12$.</p>" +
        "<p>$8x + 12 = 52 \\implies 8x = 40 \\implies x = 5$.</p>" +
        "<p>Panjang $= 3(5) + 2 = 17\\text{ cm}$ dan lebar $= 5 + 4 = 9\\text{ cm}$. Luas $= 17 \\times 9 = 153\\text{ cm}^2$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "A2",
      type: "pg",
      topic: "SPLDV Kontekstual",
      prompt:
        "Di sebuah wahana edukasi, harga 2 tiket dewasa dan 3 tiket anak-anak adalah Rp190.000,00. Harga 1 tiket dewasa dan 2 tiket anak-anak adalah Rp110.000,00. Jika Bu Rina membeli 1 tiket dewasa dan 1 tiket anak-anak, total yang harus dibayar adalah ...",
      options: ["Rp70.000,00", "Rp80.000,00", "Rp90.000,00", "Rp100.000,00"],
      answer: 1,
      explanation:
        "<p>Misalkan dewasa $= d$ dan anak $= a$:</p>" +
        "<p>(1) $2d + 3a = 190.000$, (2) $d + 2a = 110.000 \\implies 2d + 4a = 220.000$.</p>" +
        "<p>Eliminasi: $a = 30.000$, lalu $d = 110.000 - 2(30.000) = 50.000$.</p>" +
        "<p>Total $d + a = 50.000 + 30.000 = \\text{Rp80.000,00}$.</p>" +
        "<p><strong>Jawaban: B.</strong></p>",
    },
    {
      id: "A3",
      type: "pg",
      topic: "Relasi & Fungsi Linear",
      prompt:
        "Diketahui suatu fungsi linear $f(x) = ax + b$. Jika $f(2) = 7$ dan $f(5) = 16$, nilai $f(-3)$ adalah ...",
      options: ["$-10$", "$-8$", "$-5$", "$8$"],
      answer: 1,
      explanation:
        "<p>$2a + b = 7$ dan $5a + b = 16$. Kurangkan kedua persamaan: $3a = 9 \\implies a = 3$.</p>" +
        "<p>Substitusi ke persamaan pertama: $2(3) + b = 7 \\implies b = 1$, sehingga $f(x) = 3x + 1$.</p>" +
        "<p>$f(-3) = 3(-3) + 1 = -9 + 1 = -8$.</p>" +
        "<p><strong>Jawaban: B.</strong></p>",
    },
    {
      id: "A4",
      type: "pg",
      topic: "Barisan & Deret Aritmetika",
      prompt:
        "Sebuah gedung pertunjukan memiliki 12 baris kursi. Baris paling depan memuat 18 kursi, dan setiap baris di belakangnya selalu bertambah 4 kursi dari baris sebelumnya. Jumlah seluruh kursi di gedung tersebut adalah ...",
      options: ["420 kursi", "456 kursi", "480 kursi", "512 kursi"],
      answer: 2,
      explanation:
        "<p>Diketahui $a = 18$, $b = 4$, $n = 12$.</p>" +
        "<p>Baris terakhir: $U_{12} = 18 + (12 - 1)(4) = 18 + 44 = 62$.</p>" +
        "<p>Total kursi: $S_{12} = \\frac{12}{2}(18 + 62) = 6 \\times 80 = 480$ kursi.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "A5",
      type: "mcma",
      topic: "Gradien & Persamaan Garis Lurus",
      prompt:
        "Sebuah garis lurus $g$ melalui titik $A(2, 1)$ dan $B(6, 9)$. Pilih <strong>semua pernyataan yang benar</strong> tentang garis $g$!",
      options: [
        "Gradien garis $g$ adalah $2$.",
        "Persamaan garis $g$ adalah $y = 2x - 3$.",
        "Garis $g$ memotong sumbu-$Y$ di titik $(0, 3)$.",
        "Garis $h: y = 2x + 5$ sejajar dengan garis $g$.",
      ],
      answer: [0, 1, 3],
      explanation:
        "<p>Gradien: $m = \\frac{9 - 1}{6 - 2} = \\frac{8}{4} = 2$ (<strong>A benar</strong>).</p>" +
        "<p>Persamaan garis: $y - 1 = 2(x - 2) \\implies y = 2x - 3$ (<strong>B benar</strong>).</p>" +
        "<p>Saat $x = 0$, $y = -3$, jadi titik potong sumbu-$Y$ adalah $(0, -3)$, bukan $(0, 3)$ (<strong>C salah</strong>).</p>" +
        "<p>Garis $y = 2x + 5$ memiliki gradien sama ($m = 2$) dan konstanta berbeda, jadi sejajar dengan $g$ (<strong>D benar</strong>).</p>",
    },
    {
      id: "A6",
      type: "bs",
      topic: "Pertidaksamaan Linear Satu Variabel (PtLSV)",
      prompt:
        "Sebuah jasa ekspedisi menerapkan tarif dasar Rp12.000,00 ditambah Rp4.500,00 per kg berat paket. Dita hanya memiliki anggaran paling banyak Rp50.000,00 untuk mengirim paket seberat $x$ kg (berat dihitung dalam bilangan bulat kg). Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
      statements: [
        "Model matematika yang sesuai adalah $12.000 + 4.500x \\le 50.000$.",
        "Berat maksimal bilangan bulat paket yang bisa dikirim Dita adalah 9 kg.",
        "Jika Dita mengirim paket 8 kg, masih ada sisa anggaran sebesar Rp2.000,00.",
      ],
      answer: [true, false, true],
      explanation:
        "<p><strong>Pernyataan 1 (Benar):</strong> Frasa &ldquo;paling banyak Rp50.000,00&rdquo; berarti kurang dari atau sama dengan ($\\le$).</p>" +
        "<p><strong>Pernyataan 2 (Salah):</strong> $4.500x \\le 38.000 \\implies x \\le 8{,}44$. Berat bulat maksimal adalah $8$ kg (9 kg membutuhkan Rp52.500,00).</p>" +
        "<p><strong>Pernyataan 3 (Benar):</strong> Biaya 8 kg $= 12.000 + 4.500(8) = \\text{Rp48.000,00}$, sehingga sisa $= \\text{Rp2.000,00}$.</p>",
    },
    {
      id: "A7",
      type: "bs",
      topic: "Pola Bilangan & Pertumbuhan Geometri",
      prompt:
        "Mula-mula ada 5 ekor bakteri yang selalu membelah diri menjadi 2 setiap 20 menit. Di meja lain, dibuat pola batang korek api: pola ke-1 membutuhkan 4 batang, pola ke-2 membutuhkan 7 batang, pola ke-3 membutuhkan 10 batang, dan seterusnya dengan selisih tetap. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
      statements: [
        "Setelah 1 jam, jumlah bakteri menjadi 40 ekor.",
        "Setelah 2 jam, jumlah bakteri menjadi 160 ekor.",
        "Banyak batang korek api pada pola ke-15 adalah 46 batang.",
      ],
      answer: [true, false, true],
      explanation:
        "<p><strong>Pernyataan 1 (Benar):</strong> $1\\text{ jam} = 60\\text{ menit} = 3$ kali pembelahan $\\implies 5 \\times 2^3 = 5 \\times 8 = 40$ ekor.</p>" +
        "<p><strong>Pernyataan 2 (Salah):</strong> $2\\text{ jam} = 120\\text{ menit} = 6$ kali pembelahan $\\implies 5 \\times 2^6 = 5 \\times 64 = 320$ ekor.</p>" +
        "<p><strong>Pernyataan 3 (Benar):</strong> Rumus pola korek api $U_n = 4 + (n - 1)(3) = 3n + 1$, maka $U_{15} = 3(15) + 1 = 46$ batang.</p>",
    },
  ],

  // =====================================================
  // 3. GEOMETRI DAN PENGUKURAN (7 SOAL)
  // =====================================================
  geometri: [
    {
      id: "G1",
      type: "pg",
      topic: "Hubungan Garis & Sudut",
      prompt:
        "Perhatikan gambar dua garis sejajar $k \\parallel l$ yang dipotong garis transversal $m$. Besar sudut terbesar di antara kedua sudut yang ditandai adalah ...",
      visual: `
        <svg viewBox="0 0 320 140" width="320" height="140" aria-label="Diagram dua garis sejajar">
          <line x1="20" y1="40" x2="295" y2="40" stroke="#1e293b" stroke-width="2.5"/>
          <line x1="20" y1="105" x2="295" y2="105" stroke="#1e293b" stroke-width="2.5"/>
          <line x1="205" y1="12" x2="115" y2="130" stroke="#2563eb" stroke-width="2.5"/>
          <polyline points="55,35 64,40 55,45" fill="none" stroke="#1e293b" stroke-width="2"/>
          <polyline points="55,100 64,105 55,110" fill="none" stroke="#1e293b" stroke-width="2"/>
          <path d="M 206 40 A 22 22 0 0 1 170 57" fill="rgba(249,115,22,0.18)" stroke="#ea580c" stroke-width="2"/>
          <path d="M 147 88 A 22 22 0 0 1 156 105" fill="rgba(37,99,235,0.18)" stroke="#2563eb" stroke-width="2"/>
          <text x="298" y="44" font-size="13" font-weight="700" fill="#0f172a">k</text>
          <text x="298" y="109" font-size="13" font-weight="700" fill="#0f172a">l</text>
          <text x="208" y="16" font-size="13" font-weight="700" fill="#2563eb">m</text>
          <text x="202" y="61" font-size="12" font-weight="700" fill="#c2410c">(3x + 15)°</text>
          <text x="163" y="96" font-size="12" font-weight="700" fill="#1d4ed8">(2x + 35)°</text>
        </svg>`,
      options: ["$26^\\circ$", "$87^\\circ$", "$93^\\circ$", "$105^\\circ$"],
      answer: 2,
      explanation:
        "<p>Kedua sudut merupakan <strong>sudut dalam sepihak</strong>, sehingga jumlahnya $180^\\circ$:</p>" +
        "<p>$(3x + 15) + (2x + 35) = 180 \\implies 5x + 50 = 180 \\implies 5x = 130 \\implies x = 26$.</p>" +
        "<p>Sudut 1 $= 3(26) + 15 = 93^\\circ$, sudut 2 $= 2(26) + 35 = 87^\\circ$. Sudut terbesar adalah $93^\\circ$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "G2",
      type: "pg",
      topic: "Teorema Pythagoras",
      prompt:
        "Sebuah tangga sepanjang 25 meter disandarkan ke dinding vertikal dengan jarak kaki tangga ke dasar dinding 7 meter. Jika kaki tangga digeser menjauhi dinding sejauh 8 meter lagi, ujung atas tangga akan turun sejauh ...",
      options: ["4 meter", "8 meter", "12 meter", "20 meter"],
      answer: 0,
      explanation:
        "<p>Tinggi awal: $t_1 = \\sqrt{25^2 - 7^2} = \\sqrt{625 - 49} = \\sqrt{576} = 24\\text{ m}$.</p>" +
        "<p>Jarak baru dari dinding $= 7 + 8 = 15\\text{ m}$.</p>" +
        "<p>Tinggi baru: $t_2 = \\sqrt{25^2 - 15^2} = \\sqrt{625 - 225} = \\sqrt{400} = 20\\text{ m}$.</p>" +
        "<p>Ujung atas tangga turun sejauh $24 - 20 = 4$ meter. (Opsi D adalah tinggi akhir).</p>" +
        "<p><strong>Jawaban: A.</strong></p>",
    },
    {
      id: "G3",
      type: "pg",
      topic: "Skala & Luas Bangun Datar",
      prompt:
        "Pada denah taman berskala $1 : 250$, sebuah kolam berbentuk persegi panjang digambar dengan ukuran $6\\text{ cm} \\times 4\\text{ cm}$. Luas sebenarnya kolam tersebut adalah ...",
      options: [
        "$6\\text{ m}^2$",
        "$60\\text{ m}^2$",
        "$150\\text{ m}^2$",
        "$1.500\\text{ m}^2$",
      ],
      answer: 2,
      explanation:
        "<p>Panjang sebenarnya $= 6 \\times 250 = 1.500\\text{ cm} = 15\\text{ m}$.</p>" +
        "<p>Lebar sebenarnya $= 4 \\times 250 = 1.000\\text{ cm} = 10\\text{ m}$.</p>" +
        "<p>Luas sebenarnya $= 15 \\times 10 = 150\\text{ m}^2$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "G4",
      type: "pg",
      topic: "Kesebangunan Segitiga",
      prompt:
        "Pada segitiga $\\triangle ABC$, ruas garis $DE$ sejajar $BC$. Jika $AD = 6\\text{ cm}$, $DB = 4\\text{ cm}$, dan $DE = 9\\text{ cm}$, panjang sisi $BC$ adalah ...",
      visual: `
        <svg viewBox="0 0 300 178" width="300" height="178" aria-label="Segitiga sebangun ABC dan ADE">
          <polygon points="150,20 55,150 245,150" fill="rgba(37,99,235,0.06)" stroke="#1e293b" stroke-width="2.5"/>
          <line x1="93" y1="98" x2="207" y2="98" stroke="#ea580c" stroke-width="2.5"/>
          <polyline points="145,93 153,98 145,103" fill="none" stroke="#ea580c" stroke-width="2"/>
          <polyline points="145,145 153,150 145,155" fill="none" stroke="#1e293b" stroke-width="2"/>
          <text x="146" y="14" font-size="13" font-weight="800" fill="#0f172a">A</text>
          <text x="38" y="158" font-size="13" font-weight="800" fill="#0f172a">B</text>
          <text x="251" y="158" font-size="13" font-weight="800" fill="#0f172a">C</text>
          <text x="74" y="102" font-size="13" font-weight="800" fill="#c2410c">D</text>
          <text x="214" y="102" font-size="13" font-weight="800" fill="#c2410c">E</text>
          <text x="86" y="59" font-size="12" font-weight="700" fill="#334155">6 cm</text>
          <text x="41" y="131" font-size="12" font-weight="700" fill="#334155">4 cm</text>
          <text x="135" y="88" font-size="12" font-weight="700" fill="#c2410c">9 cm</text>
          <text x="138" y="169" font-size="12" font-weight="700" fill="#1d4ed8">? cm</text>
        </svg>`,
      options: ["6 cm", "12 cm", "13,5 cm", "15 cm"],
      answer: 3,
      explanation:
        "<p>Segitiga $\\triangle ADE \\sim \\triangle ABC$. Jangan lupa memakai sisi penuh $AB = AD + DB = 6 + 4 = 10\\text{ cm}$!</p>" +
        "<p>$$\\frac{AD}{AB} = \\frac{DE}{BC} \\implies \\frac{6}{10} = \\frac{9}{BC} \\implies BC = \\frac{90}{6} = 15\\text{ cm}$$</p>" +
        "<p>(Opsi A adalah jebakan jika memakai perbandingan $AD/DB = 6/4$).</p>" +
        "<p><strong>Jawaban: D.</strong></p>",
    },
    {
      id: "G5",
      type: "mcma",
      topic: "Transformasi Geometri Tunggal",
      prompt:
        "Titik $P(3, -2)$ dikenai masing-masing transformasi tunggal berikut secara terpisah (dimulai dari titik $P$ awal). Pilih <strong>semua pernyataan yang benar</strong>!",
      options: [
        "Translasi $T(-5, 4)$ menghasilkan bayangan $P'(-2, 2)$.",
        "Refleksi terhadap sumbu-$X$ menghasilkan bayangan $P'(3, 2)$.",
        "Rotasi $90^\\circ$ berlawanan arah jarum jam berpusat di $O(0, 0)$ menghasilkan $P'(-2, -3)$.",
        "Dilatasi berpusat di $O(0, 0)$ dengan faktor skala $k = 2$ menghasilkan $P'(6, -4)$.",
      ],
      answer: [0, 1, 3],
      explanation:
        "<p>Translasi: $(3 - 5, -2 + 4) = (-2, 2)$ (<strong>A benar</strong>).</p>" +
        "<p>Refleksi sumbu-$X$: $(x, y) \\to (x, -y) = (3, 2)$ (<strong>B benar</strong>).</p>" +
        "<p>Rotasi $+90^\\circ$ pusat $O(0,0)$: $(x, y) \\to (-y, x) = (2, 3)$, bukan $(-2, -3)$ (<strong>C salah</strong>).</p>" +
        "<p>Dilatasi $k = 2$: $(2 \\times 3, 2 \\times (-2)) = (6, -4)$ (<strong>D benar</strong>).</p>",
    },
    {
      id: "G6",
      type: "bs",
      topic: "Bangun Ruang Sisi Lengkung (Tabung)",
      prompt:
        "Sebuah wadah kaleng berbentuk tabung tertutup memiliki jari-jari alas $r = 7\\text{ cm}$ dan tinggi $t = 20\\text{ cm}$ (gunakan $\\pi = \\frac{22}{7}$). Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
      statements: [
        "Volume maksimal wadah tersebut adalah 3,08 liter.",
        "Luas selimut tabung adalah $880\\text{ cm}^2$.",
        "Luas permukaan seluruh wadah tertutup adalah $1.034\\text{ cm}^2$.",
      ],
      answer: [true, true, false],
      explanation:
        "<p><strong>Pernyataan 1 (Benar):</strong> $V = \\frac{22}{7} \\times 7^2 \\times 20 = 3.080\\text{ cm}^3 = 3{,}08\\text{ liter}$.</p>" +
        "<p><strong>Pernyataan 2 (Benar):</strong> $L_{\\text{selimut}} = 2 \\times \\frac{22}{7} \\times 7 \\times 20 = 880\\text{ cm}^2$.</p>" +
        "<p><strong>Pernyataan 3 (Salah):</strong> Wadah <em>tertutup</em> memiliki 2 lingkaran ($2 \\times 154 = 308\\text{ cm}^2$), jadi $L_p = 880 + 308 = 1.188\\text{ cm}^2$. ($1.034$ adalah luas tanpa tutup).</p>",
    },
    {
      id: "G7",
      type: "bs",
      topic: "Jaring-Jaring & Luas Permukaan Kubus",
      prompt:
        "Perhatikan jaring-jaring kubus bernomor 1 sampai 6 di bawah ini. Setiap persegi berukuran sama. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
      visual: `
        <svg viewBox="0 0 280 198" width="280" height="198" aria-label="Jaring-jaring kubus bernomor 1 sampai 6">
          <rect x="88" y="20" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
          <rect x="36" y="72" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
          <rect x="88" y="72" width="52" height="52" fill="#ffedd5" stroke="#ea580c" stroke-width="2.5"/>
          <rect x="140" y="72" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
          <rect x="192" y="72" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
          <rect x="88" y="124" width="52" height="52" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
          <text x="114" y="52" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">1</text>
          <text x="62" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">2</text>
          <text x="114" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#c2410c">3</text>
          <text x="166" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">4</text>
          <text x="218" y="104" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">5</text>
          <text x="114" y="156" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">6</text>
        </svg>`,
      statements: [
        "Jika persegi nomor 3 menjadi alas, maka sisi tutup (atas) adalah nomor 5.",
        "Persegi nomor 1 berhadapan dengan persegi nomor 4.",
        "Jika panjang rusuk kubus 8 cm, luas total jaring-jaring tersebut adalah $384\\text{ cm}^2$.",
      ],
      answer: [true, false, true],
      explanation:
        "<p>Ketika nomor <strong>3</strong> menjadi alas: <strong>2</strong> (kiri) berhadapan dengan <strong>4</strong> (kanan), <strong>1</strong> (belakang) berhadapan dengan <strong>6</strong> (depan), dan <strong>3</strong> (alas) berhadapan dengan <strong>5</strong> (tutup).</p>" +
        "<p><strong>Pernyataan 1 (Benar)</strong> dan <strong>Pernyataan 2 (Salah)</strong> karena 1 berhadapan dengan 6.</p>" +
        "<p><strong>Pernyataan 3 (Benar):</strong> Luas permukaan kubus $= 6s^2 = 6 \\times 8^2 = 6 \\times 64 = 384\\text{ cm}^2$.</p>",
    },
  ],

  // =====================================================
  // 4. DATA DAN PELUANG (7 SOAL)
  // =====================================================
  peluang: [
    {
      id: "P1",
      type: "pg",
      topic: "Interpretasi Diagram Lingkaran",
      prompt:
        "Diagram lingkaran menunjukkan pilihan ekstrakurikuler dari <strong>240 siswa</strong> kelas IX. Selisih banyak siswa yang mengikuti <strong>Pramuka</strong> dan <strong>Basket</strong> adalah ...",
      visual: `
        <svg viewBox="0 0 360 196" width="360" height="196" aria-label="Diagram lingkaran ekstrakurikuler 240 siswa">
          <path d="M 98 98 L 98 20 A 78 78 0 0 1 161.1 143.8 Z" fill="#2563eb" stroke="#fff" stroke-width="2"/>
          <path d="M 98 98 L 161.1 143.8 A 78 78 0 0 1 52.2 161.1 Z" fill="#16a34a" stroke="#fff" stroke-width="2"/>
          <path d="M 98 98 L 52.2 161.1 A 78 78 0 0 1 23.8 73.9 Z" fill="#f97316" stroke="#fff" stroke-width="2"/>
          <path d="M 98 98 L 23.8 73.9 A 78 78 0 0 1 98 20 Z" fill="#8b5cf6" stroke="#fff" stroke-width="2"/>
          <text x="137" y="81" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">35%</text>
          <text x="106" y="147" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">25%</text>
          <text x="53" y="116" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">72°</text>
          <text x="72" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">20%</text>

          <rect x="206" y="48" width="14" height="14" rx="3" fill="#2563eb"/>
          <text x="228" y="60" font-size="13" font-weight="700" fill="#0f172a">Pramuka (35%)</text>
          <rect x="206" y="78" width="14" height="14" rx="3" fill="#16a34a"/>
          <text x="228" y="90" font-size="13" font-weight="700" fill="#0f172a">Futsal (25%)</text>
          <rect x="206" y="108" width="14" height="14" rx="3" fill="#f97316"/>
          <text x="228" y="120" font-size="13" font-weight="700" fill="#0f172a">Basket (72°)</text>
          <rect x="206" y="138" width="14" height="14" rx="3" fill="#8b5cf6"/>
          <text x="228" y="150" font-size="13" font-weight="700" fill="#0f172a">Seni Musik (20%)</text>
        </svg>`,
      options: ["24 siswa", "36 siswa", "48 siswa", "60 siswa"],
      answer: 1,
      explanation:
        "<p>Pramuka $= 35\\% \\times 240 = 84$ siswa.</p>" +
        "<p>Basket $= \\frac{72^\\circ}{360^\\circ} \\times 240 = \\frac{1}{5} \\times 240 = 48$ siswa.</p>" +
        "<p>Selisih $= 84 - 48 = 36$ siswa.</p>" +
        "<p><strong>Jawaban: B.</strong></p>",
    },
    {
      id: "P2",
      type: "pg",
      topic: "Rata-Rata Gabungan (Nilai Susulan)",
      prompt:
        "Rata-rata nilai ulangan Matematika 18 siswa adalah 75. Setelah 2 siswa mengikuti ujian susulan, rata-rata seluruh kelas menjadi 76. Jika nilai kedua siswa susulan itu sama besar, nilai masing-masing siswa susulan adalah ...",
      options: ["80", "82", "85", "86"],
      answer: 2,
      explanation:
        "<p>Jumlah nilai 18 siswa $= 18 \\times 75 = 1.350$.</p>" +
        "<p>Jumlah nilai 20 siswa $= 20 \\times 76 = 1.520$.</p>" +
        "<p>Jumlah nilai 2 siswa susulan $= 1.520 - 1.350 = 170$.</p>" +
        "<p>Nilai masing-masing $= \\frac{170}{2} = 85$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "P3",
      type: "pg",
      topic: "Peluang Kejadian Tunggal",
      prompt:
        "Dua buah dadu bermata enam (merah dan biru) dilempar undi bersama-sama satu kali. Peluang munculnya mata dadu yang <strong>berjumlah 8</strong> adalah ...",
      options: [
        "$\\frac{1}{12}$",
        "$\\frac{1}{9}$",
        "$\\frac{5}{36}$",
        "$\\frac{1}{6}$",
      ],
      answer: 2,
      explanation:
        "<p>Banyak ruang sampel $n(S) = 6 \\times 6 = 36$.</p>" +
        "<p>Pasangan mata dadu berjumlah 8: $(2,6), (3,5), (4,4), (5,3), (6,2)$ &rarr; ada $5$ kejadian.</p>" +
        "<p>Peluang $= \\frac{5}{36}$.</p>" +
        "<p><strong>Jawaban: C.</strong></p>",
    },
    {
      id: "P4",
      type: "pg",
      topic: "Frekuensi Harapan",
      prompt:
        "Sebuah kotak berisi 5 bola merah, 7 bola biru, dan 8 bola hijau. Satu bola diambil secara acak, dicatat warnanya, lalu dikembalikan ke kotak. Jika percobaan dilakukan <strong>120 kali</strong>, frekuensi harapan terambilnya <strong>bukan bola merah</strong> adalah ...",
      options: ["30 kali", "45 kali", "75 kali", "90 kali"],
      answer: 3,
      explanation:
        "<p>Total bola $= 5 + 7 + 8 = 20$. Banyak bola bukan merah $= 7 + 8 = 15$.</p>" +
        "<p>$P(\\text{bukan merah}) = \\frac{15}{20} = \\frac{3}{4}$.</p>" +
        "<p>Frekuensi harapan $= \\frac{3}{4} \\times 120 = 90$ kali. (Opsi A adalah jebakan bola merah).</p>" +
        "<p><strong>Jawaban: D.</strong></p>",
    },
    {
      id: "P5",
      type: "mcma",
      topic: "Mean, Median, Modus & Jangkauan",
      prompt:
        "Perhatikan tabel distribusi nilai kuis sekelompok siswa berikut. Pilih <strong>semua pernyataan yang benar</strong>!",
      visual: `
        <table class="stimulus-table" aria-label="Tabel nilai kuis siswa">
          <thead>
            <tr><th>Nilai</th><th>60</th><th>70</th><th>80</th><th>90</th><th>100</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Frekuensi</strong></td><td>2</td><td>5</td><td>6</td><td>4</td><td>3</td></tr>
          </tbody>
        </table>`,
      options: [
        "Modus dan median data tersebut sama, yaitu 80.",
        "Rata-rata (mean) nilai kuis tersebut adalah 80,5.",
        "Jangkauan (range) data tersebut adalah 60.",
        "Banyak siswa yang memperoleh nilai di atas rata-rata adalah 7 orang.",
      ],
      answer: [0, 1, 3],
      explanation:
        "<p>Total siswa $= 2 + 5 + 6 + 4 + 3 = 20$ orang.</p>" +
        "<p><strong>Modus:</strong> 80 (frekuensi 6). <strong>Median:</strong> rata-rata data ke-10 dan ke-11; keduanya berada di nilai 80 (<strong>A benar</strong>).</p>" +
        "<p><strong>Mean:</strong> $\\frac{2(60)+5(70)+6(80)+4(90)+3(100)}{20} = \\frac{1.610}{20} = 80{,}5$ (<strong>B benar</strong>).</p>" +
        "<p><strong>Jangkauan:</strong> $100 - 60 = 40$, bukan 60 (<strong>C salah</strong>).</p>" +
        "<p>Di atas 80,5 adalah nilai 90 dan 100: $4 + 3 = 7$ orang (<strong>D benar</strong>).</p>",
    },
    {
      id: "P6",
      type: "bs",
      topic: "Frekuensi Relatif Percobaan",
      prompt:
        "Sebuah dadu bermata enam dilempar sebanyak <strong>50 kali</strong> dan menghasilkan tabel berikut. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
      visual: `
        <table class="stimulus-table" aria-label="Tabel hasil pelemparan dadu 50 kali">
          <thead>
            <tr><th>Mata Dadu</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Muncul</strong></td><td>8</td><td>6</td><td>10</td><td>9</td><td>7</td><td>10</td></tr>
          </tbody>
        </table>`,
      statements: [
        "Frekuensi relatif munculnya mata dadu 3 adalah 0,2.",
        "Frekuensi relatif munculnya mata dadu bilangan prima adalah 0,46.",
        "Frekuensi relatif munculnya mata dadu genap lebih kecil dari 0,45.",
      ],
      answer: [true, true, false],
      explanation:
        "<p><strong>Pernyataan 1 (Benar):</strong> $f_r(3) = \\frac{10}{50} = 0{,}2$.</p>" +
        "<p><strong>Pernyataan 2 (Benar):</strong> Bilangan prima pada dadu adalah $2, 3, 5 \\implies 6 + 10 + 7 = 23$. $f_r = \\frac{23}{50} = 0{,}46$.</p>" +
        "<p><strong>Pernyataan 3 (Salah):</strong> Genap ($2, 4, 6$) $= 6 + 9 + 10 = 25 \\implies f_r = \\frac{25}{50} = 0{,}50 > 0{,}45$.</p>",
    },
    {
      id: "P7",
      type: "bs",
      topic: "Literasi Diagram Batang",
      prompt:
        "Diagram batang berikut menunjukkan jumlah buku yang terjual di Koperasi Sekolah selama 5 hari. Tentukan <strong>Benar</strong> atau <strong>Salah</strong>:",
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

          <rect x="58" y="75" width="36" height="75" rx="4" fill="#3b82f6"/>
          <text x="76" y="69" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">30</text>
          <text x="76" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Sen</text>

          <rect x="112" y="37.5" width="36" height="112.5" rx="4" fill="#2563eb"/>
          <text x="130" y="31.5" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">45</text>
          <text x="130" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Sel</text>

          <rect x="166" y="87.5" width="36" height="62.5" rx="4" fill="#f97316"/>
          <text x="184" y="81.5" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">25</text>
          <text x="184" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Rab</text>

          <rect x="220" y="25" width="36" height="125" rx="4" fill="#16a34a"/>
          <text x="238" y="19" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">50</text>
          <text x="238" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Kam</text>

          <rect x="274" y="50" width="36" height="100" rx="4" fill="#8b5cf6"/>
          <text x="292" y="44" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">40</text>
          <text x="292" y="168" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Jum</text>
        </svg>`,
      statements: [
        "Rata-rata penjualan buku per hari adalah 38 buku.",
        "Kenaikan penjualan dari hari Rabu ke hari Kamis sebesar 50%.",
        "Total buku yang terjual dalam 5 hari tersebut adalah 190 buku.",
      ],
      answer: [true, false, true],
      explanation:
        "<p><strong>Pernyataan 3 (Benar):</strong> Total $= 30 + 45 + 25 + 50 + 40 = 190$ buku.</p>" +
        "<p><strong>Pernyataan 1 (Benar):</strong> Rata-rata $= \\frac{190}{5} = 38$ buku/hari.</p>" +
        "<p><strong>Pernyataan 2 (Salah):</strong> Dari 25 (Rabu) naik ke 50 (Kamis) berarti bertambah 25 buku: $\\frac{25}{25} \\times 100\\% = 100\\%$, bukan $50\\%$.</p>",
    },
  ],
};

// =======================================================
// STATE SESI (Hanya di memori, tidak disimpan ke server)
// =======================================================
const LETTERS = ["A", "B", "C", "D"];
const DEFAULT_TIMER_SEC = 17 * 60 + 30; // 17:30 per materi

const state = {
  domain: "bilangan",
  index: 0,
  showAll: false,
  answers: {}, // { B1: 2, B5: [0,2], B6: [false, true, true] }
  checked: {}, // { B1: true }
  timerSec: DEFAULT_TIMER_SEC,
  timerId: null,
};

// =======================================================
// INISIALISASI
// =======================================================
document.addEventListener("DOMContentLoaded", () => {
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
    if (nama) {
      pill.textContent = nama;
    }
  } catch (_) {
    // Tetap gunakan label default bila sesi belum ada
  }
}

function readFocusParam() {
  const params = new URLSearchParams(window.location.search);
  const fokus = (params.get("fokus") || "").toLowerCase();
  if (BANK_SOAL[fokus]) {
    state.domain = fokus;
  }
}

function bindEvents() {
  document.querySelectorAll(".domain-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.domain;
      if (!BANK_SOAL[target] || target === state.domain) return;
      state.domain = target;
      state.index = 0;
      document.getElementById("summaryCard").classList.add("hidden");
      renderAll();
    });
  });

  document.getElementById("toggleViewBtn").addEventListener("click", () => {
    state.showAll = !state.showAll;
    renderAll();
  });

  document.getElementById("revealAllBtn").addEventListener("click", () => {
    const list = BANK_SOAL[state.domain];
    const allChecked = list.every((q) => Boolean(state.checked[q.id]));
    list.forEach((q) => {
      state.checked[q.id] = !allChecked;
    });
    renderAll();
  });

  document.getElementById("resetDomainBtn").addEventListener("click", () => {
    const list = BANK_SOAL[state.domain];
    list.forEach((q) => {
      delete state.answers[q.id];
      delete state.checked[q.id];
    });
    state.index = 0;
    document.getElementById("summaryCard").classList.add("hidden");
    renderAll();
  });

  document.getElementById("prevBtn").addEventListener("click", () => {
    if (state.index > 0) {
      state.index -= 1;
      renderAll();
      window.scrollTo({ top: 180, behavior: "smooth" });
    }
  });

  document.getElementById("nextBtn").addEventListener("click", () => {
    const list = BANK_SOAL[state.domain];
    if (state.index < list.length - 1) {
      state.index += 1;
      renderAll();
      window.scrollTo({ top: 180, behavior: "smooth" });
    }
  });

  document.getElementById("showSummaryBtn").addEventListener("click", () => {
    renderSummary();
    const card = document.getElementById("summaryCard");
    card.classList.remove("hidden");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  // Timer
  document
    .getElementById("timerToggleBtn")
    .addEventListener("click", toggleTimer);
  document
    .getElementById("timerResetBtn")
    .addEventListener("click", resetTimer);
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
  // Update tab aktif & progres tiap domain
  document.querySelectorAll(".domain-tab").forEach((btn) => {
    const dom = btn.dataset.domain;
    btn.classList.toggle("active", dom === state.domain);
    const list = BANK_SOAL[dom];
    const done = list.filter(
      (q) => isAnswered(q) || state.checked[q.id],
    ).length;
    const el = document.getElementById("prog-" + dom);
    if (el) el.textContent = `${done}/${list.length}`;
  });

  // Update tombol toolbar
  const toggleBtn = document.getElementById("toggleViewBtn");
  toggleBtn.textContent = state.showAll ? "Mode 1 Soal" : "Tampil Semua";
  toggleBtn.classList.toggle("active", state.showAll);

  const list = BANK_SOAL[state.domain];
  const allChecked = list.every((q) => Boolean(state.checked[q.id]));
  document.getElementById("revealAllBtn").textContent = allChecked
    ? "Tutup Pembahasan"
    : "Buka Pembahasan";

  renderQuestionNav(list);
  renderQuestions(list);

  // Footer navigasi langkah
  const footer = document.getElementById("stepFooter");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  footer.classList.toggle("hidden", false);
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
    </div>
    <p class="q-prompt">${q.prompt}</p>
    ${hintHtml}
    ${visualHtml}
    <div class="q-input-area"></div>
    <div class="q-actions">
      <button type="button" class="btn-check">${checked ? "Sembunyikan Pembahasan" : "Cek Jawaban & Pembahasan"}</button>
      <button type="button" class="btn-clear">Reset Soal</button>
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
  if (q.type === "pg") {
    inputArea.appendChild(buildPgOptions(q, checked));
  } else if (q.type === "mcma") {
    inputArea.appendChild(buildMcmaOptions(q, checked));
  } else if (q.type === "bs") {
    inputArea.appendChild(buildBsTable(q, checked));
  }

  card.querySelector(".btn-check").addEventListener("click", () => {
    state.checked[q.id] = !state.checked[q.id];
    renderAll();
  });

  card.querySelector(".btn-clear").addEventListener("click", () => {
    delete state.answers[q.id];
    delete state.checked[q.id];
    renderAll();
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
  const list = BANK_SOAL[state.domain];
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
      <button type="button" class="btn-check" id="summaryCheckAllBtn">Tampilkan Semua Kunci &amp; Pembahasan</button>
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
  if (typeof window.renderMathInElement !== "function") {
    setTimeout(() => {
      if (typeof window.renderMathInElement === "function") {
        window.renderMathInElement(document.body, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
          ],
          throwOnError: false,
        });
      }
    }, 250);
    return;
  }
  window.renderMathInElement(document.body, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false },
    ],
    throwOnError: false,
  });
}
