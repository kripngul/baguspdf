// Membuat halaman web BagusPDF (folder public/) dari ../olahpdf.html.
// Jalankan: node build.mjs   — ganti SITE setelah domain .com tersambung.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = process.env.SITE || 'https://baguspdf.com';
const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(dir, 'public');
const src = fs.readFileSync(path.join(dir, '..', 'olahpdf.html'), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tools = [...src.matchAll(/^\s*(?:const TOOLS=\[)?\s*\{id:'([^']+)',g:'(\w+)',name:'([^']+)',desc:'([^']+)'/gm)].map(m => ({ id: m[1], g: m[2], name: m[3], desc: m[4] }));

// t: judul di Google, d: deskripsi, s: langkah, q: tanya jawab
const P = {
  'tanya-ai': { t: 'Tanya AI: Ringkas & Terjemahkan PDF Gratis', d: 'Ringkas, terjemahkan, atau tanyakan isi PDF dan Word kepada AI dalam bahasa Indonesia. Gratis, tanpa daftar akun.',
    s: ['Unggah PDF, Word .docx, atau file teks.', 'Pilih perintah siap pakai atau tulis pertanyaan Anda.', 'Baca jawabannya, lalu periksa kembali bagian yang penting.'],
    q: [['Apakah dokumen saya dikirim ke server?', 'Ya, khusus fitur AI. Isi dokumen dikirim ke Google Gemini untuk dijawab, jadi jangan unggah dokumen rahasia.'], ['Apakah jawabannya pasti benar?', 'Tidak selalu. AI bisa keliru, jadi cocokkan dengan dokumen aslinya.']] },
  'cek-ejaan': { t: 'Cek Typo dan Ejaan Online dengan AI Gratis (EYD & KBBI)', d: 'Periksa salah ketik, ejaan EYD, kata tidak baku, dan kalimat rancu di tugas, makalah, skripsi, atau surat. Gratis, cukup unggah PDF atau Word.',
    s: ['Unggah tugas atau dokumen dalam bentuk PDF, Word .docx, atau .txt.', 'Pilih Cari salah ketik, Cek ejaan (EYD), Kata tidak baku, atau perintah lain.', 'Perbaiki tulisan Anda sesuai daftar temuan, atau unduh versi yang sudah dibetulkan sebagai Word.'],
    q: [['Apakah bisa untuk skripsi yang panjang?', 'Bisa, tetapi AI menampilkan paling banyak sekitar 40 temuan sekali periksa. Untuk hasil terbaik, periksa per bab dengan Pisah PDF.'], ['Apakah hasilnya pasti benar?', 'Tidak selalu. AI bisa salah menandai nama atau istilah khusus, jadi tetap baca ulang sebelum mengganti tulisan Anda.'], ['Apakah tulisan saya disimpan?', 'BagusPDF tidak menyimpannya. Isi dokumen dikirim ke Google Gemini untuk diperiksa, jadi jangan unggah dokumen rahasia.']] },
  'cek-cv': { t: 'Cek CV dan Surat Lamaran Kerja dengan AI Gratis', d: 'AI menilai CV atau surat lamaran kerja Anda, lalu memberi saran perbaikan, cek ejaan, dan contoh kalimat yang lebih kuat. Gratis, bahasa Indonesia.',
    s: ['Unggah CV atau surat lamaran dalam bentuk PDF atau Word.', 'Isi posisi yang dilamar bila ingin dicocokkan dengan lowongan.', 'Pilih Nilai CV saya, Cek surat lamaran, Perkuat kalimat, atau perintah lain, lalu baca sarannya.'],
    q: [['Apakah data pribadi saya aman?', 'Isi CV dikirim ke Google Gemini untuk dinilai. Sebelum dikirim, email, nomor HP, dan NIK di teks disembunyikan otomatis. Pada PDF hasil scan hal ini tidak bisa dilakukan, jadi tutupi dulu data pribadi Anda.'], ['Apakah AI akan mengarang pengalaman?', 'Tidak seharusnya. AI diminta hanya memakai isi CV Anda dan memberi tempat isian bila angka belum ada. Tetap periksa kembali sebelum dipakai.'], ['Bisa untuk CPNS dan BUMN?', 'Bisa. Tulis posisinya di kolom Posisi yang dilamar, lalu pilih Cocokkan dengan posisi.']] },
  'pdf-ke-word': { t: 'PDF ke Word Online Gratis Tanpa Daftar', d: 'Ubah PDF menjadi Word (.docx) yang bisa diedit, gratis dan tanpa watermark. File diproses di perangkat Anda.',
    s: ['Pilih file PDF.', 'Pilih hasil: teks yang bisa diedit, atau halaman persis seperti aslinya dalam bentuk gambar.', 'Proses, lalu unduh file Word.'],
    q: [['Apakah tata letaknya sama persis?', 'Mode teks meniru paragraf dan ukuran huruf, tetapi gambar dan garis tabel tidak ikut. Untuk tampilan yang sama, pakai mode gambar; teksnya tidak bisa diedit.'], ['Bagaimana kalau PDF hasil scan?', 'Gunakan alat OCR agar tulisan di gambar menjadi teks.']] },
  'pdf-ke-excel': { t: 'PDF ke Excel Online Gratis: Tabel Jadi XLSX', d: 'Ubah tabel di PDF menjadi Excel .xlsx yang bisa dihitung. Gratis, tanpa daftar akun, file diproses di perangkat Anda.',
    s: ['Pilih file PDF yang berisi tabel.', 'Pilih tabel saja atau beserta teksnya, lalu susunan lembar dan format angka.', 'Proses, unduh file Excel, lalu cocokkan angkanya dengan PDF asli.'],
    q: [['Apakah angkanya bisa langsung dijumlahkan?', 'Bisa. Angka seperti 1.250.000 atau Rp 1.250.000 menjadi angka Excel. Tanggal, NIK, nomor HP, dan nomor panjang tetap teks agar tidak berubah.'], ['Bisa untuk rekening koran atau mutasi bank?', 'Bisa dicoba bila PDF-nya asli dari bank, bukan hasil scan. Buka dulu kuncinya bila memakai kata sandi. Tabel tanpa garis ditebak dari jarak antarkolom, jadi periksa hasilnya.'], ['Bagaimana kalau PDF hasil scan?', 'Gunakan alat OCR, lalu pilih simpan sebagai Excel.'], ['Apakah file saya diunggah?', 'Tidak. PDF dibaca dan diubah di browser pada perangkat Anda.']] },
  'word-ke-pdf': { t: 'Word ke PDF Online Gratis (A4 & F4)', d: 'Ubah Word .docx menjadi PDF dengan kertas A4, F4/Folio, atau Letter. Gratis, tanpa daftar akun.',
    s: ['Pilih file Word .docx.', 'Atur ukuran kertas, margin, dan perataan.', 'Proses, lalu unduh PDF.'],
    q: [['Apakah file .doc lama bisa dipakai?', 'Simpan ulang dulu sebagai .docx di Word.'], ['Apakah semua format ikut?', 'Judul, paragraf, daftar, tabel, dan gambar ikut. Jenis huruf serta header dan footer disederhanakan.']] },
  'excel-ke-pdf': { t: 'Excel ke PDF Online Gratis (A4 & F4)', d: 'Ubah file Excel .xlsx menjadi PDF siap cetak. Tabel lebar otomatis dimuat di halaman. Gratis, tanpa daftar akun.',
    s: ['Pilih file Excel .xlsx.', 'Atur lembar, ukuran kertas, dan garis tabel.', 'Proses, lalu unduh PDF.'],
    q: [['Apakah file .xls lama bisa dipakai?', 'Simpan ulang dulu sebagai .xlsx di Excel.'], ['Apakah grafik ikut?', 'Belum. Isi sel, warna, garis, dan sel gabungan ikut, tetapi grafik dan gambar tidak.']] },
  'excel-ke-word': { t: 'Excel ke Word Online Gratis: Tabel Bisa Diedit', d: 'Ubah tabel Excel .xlsx menjadi tabel Word .docx yang bisa diedit. Gratis, diproses di perangkat Anda.',
    s: ['Pilih file Excel .xlsx.', 'Atur lembar dan ukuran kertas.', 'Proses, lalu unduh file Word.'],
    q: [['Apakah rumusnya masih berjalan?', 'Tidak. Word menerima hasil hitungnya, bukan rumusnya.'], ['Bisa semua lembar sekaligus?', 'Bisa. Setiap lembar menjadi bagian tersendiri.']] },
  'powerpoint-ke-pdf': { t: 'PowerPoint ke PDF Online Gratis (PPTX ke PDF)', d: 'Ubah PowerPoint .pptx menjadi PDF, satu slide satu halaman. Gratis, tanpa watermark, diproses di perangkat Anda.',
    s: ['Pilih file PowerPoint .pptx.', 'Pilih kualitas.', 'Proses, lalu unduh PDF.'],
    q: [['Apakah file .ppt lama bisa dipakai?', 'Simpan ulang dulu sebagai .pptx di PowerPoint.'], ['Apakah tampilannya sama persis?', 'Tidak selalu. Huruf yang tidak ada di perangkat diganti, dan grafik, animasi, serta video tidak ikut.']] },
  'powerpoint-ke-word': { t: 'PowerPoint ke Word Online Gratis (PPTX ke DOCX)', d: 'Ubah isi PowerPoint .pptx menjadi dokumen Word yang bisa diedit, atau gambar setiap slide. Gratis.',
    s: ['Pilih file PowerPoint .pptx.', 'Pilih teks yang bisa diedit atau gambar slide.', 'Proses, lalu unduh file Word.'],
    q: [['Apakah posisi teks sama seperti slide?', 'Pada mode teks, isi disusun dari atas ke bawah. Pakai mode gambar bila ingin tampilan slide.']] },
  'gambar-ke-pdf': { t: 'JPG ke PDF: Satukan Foto Jadi PDF Gratis', d: 'Ubah foto dokumen jadi PDF rapi seperti hasil scan, cocok untuk KTP, KK, dan ijazah. Bisa banyak foto, tanpa watermark.',
    s: ['Pilih satu atau beberapa gambar.', 'Periksa pratinjau kertas. Bila perlu, atur tepi, tampilan, dan ukuran halaman.', 'Proses, lalu unduh PDF.'],
    q: [['Bisa banyak foto sekaligus?', 'Bisa. Urutan daftar menjadi urutan halaman.'], ['Apakah foto saya diunggah?', 'Tidak. Foto diproses di browser Anda.']] },
  'pdf-ke-jpg': { t: 'PDF ke JPG atau PNG Online Gratis', d: 'Simpan setiap halaman PDF sebagai gambar JPG atau PNG. Pilih kualitas 90, 144, atau 216 dpi.',
    s: ['Pilih file PDF.', 'Pilih JPG atau PNG serta kualitasnya.', 'Proses, lalu unduh gambarnya.'],
    q: [['Bagaimana kalau PDF punya banyak halaman?', 'Semua gambar dikemas dalam satu file ZIP.']] },
  'ocr': { t: 'OCR Online Gratis: Scan ke Teks Bahasa Indonesia', d: 'Ubah PDF hasil scan atau foto dokumen menjadi Word, Excel, atau TXT. Mendukung bahasa Indonesia dan Inggris.',
    s: ['Pilih PDF hasil scan atau foto dokumen.', 'Pilih bahasa dan format hasil.', 'Proses, lalu salin teks atau unduh filenya.'],
    q: [['Mengapa pertama kali agak lama?', 'Browser mengunduh data bahasa lebih dulu.'], ['Apakah tabel ikut?', 'Ya, bila disimpan sebagai Excel. Tabel bergaris dari scan yang lurus dan tajam hasilnya paling baik. Di Word dan TXT hanya tulisannya yang ikut.'], ['Apakah angkanya pasti benar?', 'Tidak selalu. OCR bisa salah membaca angka, jadi sel yang meragukan diberi warna kuning di Excel. Cocokkan semuanya dengan dokumen asli.'], ['Berapa batas halamannya?', '60 halaman sekali proses.']] },
  'gabung-pdf': { t: 'Gabung PDF Online Gratis Tanpa Watermark', d: 'Satukan beberapa file PDF menjadi satu sesuai urutan Anda. Gratis dan diproses di perangkat sendiri.',
    s: ['Pilih dua PDF atau lebih.', 'Atur urutannya.', 'Proses, lalu unduh PDF gabungan.'],
    q: [['Apakah kualitasnya turun?', 'Tidak. Halaman disalin tanpa dikompres ulang.']] },
  'pisah-pdf': { t: 'Pisah PDF Online Gratis per Halaman', d: 'Pecah PDF per halaman, per rentang, atau ambil halaman tertentu menjadi PDF baru. Gratis.',
    s: ['Pilih file PDF.', 'Pilih cara memisah dan nomor halaman.', 'Proses, lalu unduh hasilnya.'],
    q: [['Bagaimana menulis nomor halaman?', 'Contohnya 1-3, 5, 8-10. Anda juga bisa mengklik gambar halamannya.']] },
  'hapus-halaman': { t: 'Hapus Halaman PDF Online Gratis', d: 'Buang halaman yang tidak diperlukan dari PDF cukup dengan mengkliknya. Gratis, tanpa daftar akun.',
    s: ['Pilih file PDF.', 'Klik halaman yang ingin dibuang.', 'Proses, lalu unduh PDF.'], q: [['Apakah file asli berubah?', 'Tidak. Hasilnya menjadi file baru.']] },
  'susun-halaman': { t: 'Urutkan Halaman PDF Online Gratis', d: 'Ubah urutan halaman PDF dengan diseret, atau ambil halaman tertentu saja. Gratis dan bisa di HP.',
    s: ['Pilih file PDF.', 'Seret halaman atau pakai tombol panah.', 'Proses, lalu unduh PDF.'], q: [['Bisa mengambil sebagian halaman?', 'Bisa. Klik halaman untuk mengeluarkannya dari hasil.']] },
  'putar-pdf': { t: 'Putar PDF Online Gratis', d: 'Perbaiki halaman PDF yang miring atau terbalik, lalu simpan hasilnya. Gratis.',
    s: ['Pilih file PDF.', 'Klik halaman untuk memutarnya 90 derajat.', 'Proses, lalu unduh PDF.'], q: [['Apakah putarannya tersimpan?', 'Ya, hasil unduhan tetap dalam posisi baru.']] },
  'kompres-pdf': { t: 'Kompres PDF 200 KB, 500 KB, 1 MB Gratis', d: 'Perkecil PDF sampai ukuran tertentu: 100 KB, 200 KB, 500 KB, 1 MB, atau ukuran sendiri. Gratis, tanpa daftar akun.',
    s: ['Pilih file PDF.', 'Pilih tingkat kompresi atau ukuran maksimal, misalnya 200 KB.', 'Proses, lalu unduh PDF.'], q: [['Apakah semua PDF bisa menjadi 200 KB?', 'Tidak. PDF dengan banyak halaman mungkin tidak bisa sekecil itu tanpa menjadi buram. BagusPDF memberi tahu ukuran terkecil yang dicapai.'], ['Apakah teks masih bisa disalin?', 'Umumnya tidak, karena halaman disimpan sebagai gambar. Paling cocok untuk PDF scan atau penuh foto.']] },
  'nomor-halaman': { t: 'Beri Nomor Halaman PDF Online Gratis', d: 'Tambahkan nomor halaman ke PDF dengan posisi, format, dan ukuran huruf pilihan Anda.',
    s: ['Pilih file PDF.', 'Atur posisi dan format nomor.', 'Proses, lalu unduh PDF.'], q: [['Bisa mulai bukan dari halaman pertama?', 'Bisa. Atur halaman awal dan nomor pertamanya.']] },
  'watermark': { t: 'Watermark PDF Online Gratis', d: 'Tambahkan teks seperti RAHASIA atau nama Anda ke setiap halaman PDF.',
    s: ['Pilih file PDF.', 'Tulis teks, lalu atur warna dan kepekatan.', 'Proses, lalu unduh PDF.'], q: [['Apakah ada watermark BagusPDF?', 'Tidak. Hanya teks Anda yang ditambahkan.']] },
  'tanda-tangan': { t: 'Tanda Tangan PDF Online Gratis di HP & Laptop', d: 'Gambar, ketik, atau unggah tanda tangan dan cap, lalu tempel ke PDF. Gratis, tanpa daftar akun.',
    s: ['Pilih file PDF.', 'Gambar, ketik, atau unggah tanda tangan.', 'Geser ke posisi yang tepat, lalu unduh PDF.'],
    q: [['Apakah ini tanda tangan elektronik tersertifikasi?', 'Bukan. Ini tanda tangan berbentuk gambar.'], ['Bisa untuk paraf semua halaman?', 'Bisa, gunakan pilihan tempel di semua halaman.']] },
  'pas-foto': { t: 'Pas Foto Online Gratis 2x3, 3x4, 4x6 + Ganti Latar Merah/Biru', d: 'Buat pas foto 2x3, 3x4, atau 4x6 dari foto HP, ganti background jadi merah, biru, atau putih, lalu cetak di kertas 4R atau A4. Gratis, foto tidak diunggah.',
    s: ['Pilih foto wajah menghadap depan dengan bahu terlihat.', 'Pilih ukuran 2x3, 3x4, 4x6, atau 3,5x4,5 dan warna latar merah, biru, atau putih. Geser dan perbesar bila perlu.', 'Unduh satu pas foto (JPG), atau lembar cetak 4R/A4 berisi banyak foto yang siap digunting.'],
    q: [['Apakah foto saya diunggah ke server?', 'Tidak. Latar dihapus dan foto dipotong langsung di HP atau komputer Anda.'], ['Berapa ukuran pikselnya?', 'Disimpan 300 dpi: 2x3 = 236×354 px, 3x4 = 354×472 px, 4x6 = 472×709 px.'], ['Latar merah atau biru, mana yang benar?', 'Tergantung instansi tujuan. Ikuti aturan di pengumuman pendaftaran, misalnya CPNS, sekolah, atau kampus.'], ['Bagaimana mencetak di A4 agar ukurannya pas?', 'Saat mencetak, pilih skala 100% atau ukuran sebenarnya, jangan "fit to page".']] },
  'e-meterai': { t: 'Cara Membubuhkan e-Meterai di PDF', d: 'Panduan menyiapkan PDF dan membubuhkan e-Meterai resmi pada dokumen Anda.', s: [], q: [] },
  'kunci-pdf': { t: 'Kunci PDF dengan Password Online Gratis', d: 'Pasang kata sandi pada PDF dengan enkripsi AES-256. Diproses di perangkat Anda, gratis.',
    s: ['Pilih file PDF.', 'Ketik kata sandi dua kali.', 'Proses, lalu unduh PDF terkunci.'],
    q: [['Bagaimana kalau lupa kata sandi?', 'BagusPDF tidak menyimpannya dan tidak bisa memulihkannya.'], ['Apakah larangan cetak selalu berlaku?', 'Larangan cetak dan salin bergantung pada aplikasi pembaca PDF. Pengaman utamanya adalah kata sandi pembuka.']] },
  'buka-kunci': { t: 'Buka Kunci PDF Online Gratis', d: 'Hapus kata sandi dari PDF yang sandinya Anda ketahui. Diproses di perangkat Anda.',
    s: ['Pilih PDF yang terkunci.', 'Masukkan kata sandinya.', 'Proses, lalu unduh PDF tanpa sandi.'], q: [['Bisa membuka tanpa tahu sandi?', 'Tidak. BagusPDF tidak menebak atau membobol kata sandi.']] },
};
// halaman panduan (artikel)
const G = {
  'panduan-kompres-pdf-lamaran-kerja': { t: 'Cara Kompres PDF untuk Lamaran Kerja dan CPNS', d: 'Langkah mengecilkan PDF menjadi 200 KB, 500 KB, atau 1 MB untuk unggah berkas lamaran kerja dan CPNS, tanpa aplikasi.',
    h: `<p>Banyak portal lamaran membatasi ukuran file. Batasnya berbeda di setiap instansi dan jenis dokumen, jadi <b>baca dulu ketentuan di portal tempat Anda mendaftar</b>.</p>
<h2 class="h2">1. Siapkan dokumen yang jelas</h2><p>Bila dokumen masih berupa foto, ubah dulu dengan <a href="/gambar-ke-pdf">Gambar ke PDF</a>. Tepi kertas dipotong dan latarnya diputihkan, sehingga tulisan lebih mudah dibaca setelah dikompres. Untuk ijazah atau sertifikat berwarna, pilih Scan berwarna, kecuali portal meminta lain.</p>
<h2 class="h2">2. Satukan bila diminta satu file</h2><p>Gunakan <a href="/gabung-pdf">Gabung PDF</a>, lalu urutkan sesuai ketentuan. Halaman yang tidak diperlukan bisa dibuang dengan <a href="/hapus-halaman">Hapus halaman</a>.</p>
<h2 class="h2">3. Kompres sampai batas ukuran</h2><ol><li>Buka <a href="/kompres-pdf">Kompres PDF</a> dan pilih file.</li><li>Pilih ukuran maksimal, misalnya 200 KB, 500 KB, atau 1 MB. Batas lain bisa diisi lewat Ukuran sendiri.</li><li>Proses, lalu unduh.</li></ol>
<h2 class="h2">Sebelum dikompres: cek isi CV</h2><p>Minta saran AI untuk CV atau surat lamaran Anda lewat <a href="/cek-cv">Cek CV &amp; surat lamaran</a>: nilai, ejaan, dan kalimat yang lebih kuat.</p>
<h2 class="h2">4. Periksa sebelum diunggah</h2><ul><li>Buka hasilnya dan perbesar. Nama, nomor, tanggal, cap, dan tanda tangan harus terbaca.</li><li>Pastikan halaman lengkap dan tidak terbalik.</li><li>Simpan file aslinya, jangan ditimpa.</li></ul>
<h2 class="h2">Bila hasilnya buram</h2><p>Kurangi jumlah halaman, potong tepi foto yang tidak perlu, atau gunakan batas ukuran yang lebih besar bila portal mengizinkan. Satu file dengan banyak halaman sulit menjadi 200 KB tanpa kehilangan kejelasan.</p>
<h2 class="h2">Apakah dokumen saya aman?</h2><p>Alat di atas memproses file di browser Anda dan tidak mengunggahnya ke server BagusPDF. Berhati-hatilah memakai komputer umum: hapus file unduhan setelah selesai.</p>
<p><a href="/kompres-pdf">Buka Kompres PDF</a></p>` },
  'panduan-scan-dokumen-pakai-hp': { t: 'Cara Scan Dokumen Pakai HP Jadi PDF Tanpa Aplikasi', d: 'Foto KTP, KK, ijazah, atau surat dengan kamera HP, lalu ubah menjadi PDF rapi seperti hasil mesin scan. Gratis, tanpa instal aplikasi.',
    h: `<p>Tidak punya mesin scan? Kamera HP sudah cukup. Hasil foto bisa dirapikan menjadi PDF yang terlihat seperti hasil scan: kertas lurus, latar putih, dan tulisan jelas.</p>
<h2 class="h2">1. Foto dokumennya dengan benar</h2><ul><li>Letakkan kertas di atas alas yang warnanya berbeda, misalnya meja kayu gelap. Tepi kertas jadi mudah dikenali.</li><li>Cari cahaya terang yang merata. Hindari bayangan tangan atau HP di atas kertas.</li><li>Matikan lampu kilat bila kertasnya mengilap.</li><li>Usahakan seluruh kertas masuk ke foto. Sedikit miring tidak masalah.</li></ul>
<h2 class="h2">2. Ubah menjadi PDF</h2><ol><li>Buka <a href="/gambar-ke-pdf">Gambar ke PDF</a> di browser HP.</li><li>Pilih satu atau beberapa foto. Urutan foto menjadi urutan halaman.</li><li>Periksa pratinjaunya. Bila tepi kertas kurang pas, tekan Atur tepi lalu geser titik sudutnya.</li><li>Pilih tampilan: Scan berwarna untuk dokumen bercap atau berwarna, Scan hitam putih untuk surat biasa.</li><li>Pilih ukuran halaman A4 atau F4, lalu proses dan unduh.</li></ol>
<h2 class="h2">3. Kecilkan bila perlu</h2><p>Bila portal membatasi ukuran file, lanjutkan dengan <a href="/kompres-pdf">Kompres PDF</a> dan pilih batasnya, misalnya 500 KB. Langkah lengkapnya ada di <a href="/panduan-kompres-pdf-lamaran-kerja">panduan kompres berkas lamaran</a>.</p>
<h2 class="h2">Apakah foto KTP saya aman?</h2><p>Gambar ke PDF memproses foto di browser Anda dan tidak mengunggahnya ke server BagusPDF. Tetap berhati-hati membagikan foto KTP dan KK. Bila perlu, tambahkan <a href="/watermark">watermark</a> seperti "Hanya untuk pendaftaran" sebelum dikirim.</p>
<p><a href="/gambar-ke-pdf">Buka Gambar ke PDF</a></p>` },
  'panduan-tanda-tangan-pdf-di-hp': { t: 'Cara Tanda Tangan PDF di HP Tanpa Print', d: 'Bubuhkan tanda tangan, paraf, cap, atau tanggal ke PDF langsung dari HP atau laptop, tanpa mencetak dan tanpa aplikasi.',
    h: `<p>Surat pernyataan, formulir, atau kontrak sering harus ditandatangani lalu dikirim lagi sebagai PDF. Anda tidak perlu mencetak dan memindainya.</p>
<h2 class="h2">Langkah-langkah</h2><ol><li>Buka <a href="/tanda-tangan">Tanda tangan PDF</a> dan pilih file PDF.</li><li>Buat tanda tangan dengan salah satu cara: Gambar dengan jari atau mouse, Ketik nama, atau Unggah gambar tanda tangan atau cap.</li><li>Tekan Tempel ke halaman, lalu geser dan atur ukurannya di posisi yang tepat.</li><li>Untuk paraf di setiap halaman, centang Tempel di semua halaman.</li><li>Tambahkan tanggal atau teks lain lewat tab Tanggal / teks bila diperlukan.</li><li>Simpan, lalu unduh PDF yang sudah ditandatangani.</li></ol>
<h2 class="h2">Tips agar terlihat rapi</h2><ul><li>Saat menggambar di HP, putar layar ke posisi mendatar agar bidangnya lebih lebar.</li><li>Untuk tanda tangan dari kertas, tulis dengan pulpen hitam di kertas putih, lalu foto dengan cahaya terang.</li><li>Perbesar hasilnya dan pastikan tanda tangan tidak menutupi tulisan.</li></ul>
<h2 class="h2">Apakah tanda tangan ini sah?</h2><p>Hasilnya adalah tanda tangan berbentuk gambar, bukan tanda tangan elektronik tersertifikasi. Untuk banyak keperluan sehari-hari ini sudah cukup, tetapi beberapa instansi meminta tanda tangan elektronik resmi atau <a href="/e-meterai">e-Meterai</a>. Tanyakan dulu ke pihak yang meminta dokumen.</p>
<p><a href="/tanda-tangan">Buka Tanda tangan PDF</a></p>` },
  'panduan-ukuran-kertas-f4-a4': { t: 'Ukuran Kertas F4, Folio, dan A4 dalam cm untuk PDF', d: 'Beda ukuran kertas F4/Folio dan A4, kapan memakainya, dan cara membuat PDF ukuran F4 dari Word atau foto.',
    h: `<p>Di Indonesia banyak dokumen resmi masih memakai kertas F4, sering disebut Folio. Masalahnya, Word dan banyak aplikasi tidak menyediakan ukuran ini, sehingga hasil cetak bisa terpotong atau menyisakan ruang kosong.</p>
<h2 class="h2">Ukurannya</h2><ul><li><b>A4</b>: 21 × 29,7 cm. Ukuran standar internasional.</li><li><b>F4 / Folio</b>: sekitar 21,5 × 33 cm. Lebih panjang sekitar 3,3 cm daripada A4. Sebagian toko dan percetakan memakai 21 × 33 cm.</li><li><b>Letter</b>: 21,6 × 27,9 cm. Umum di Amerika Serikat.</li></ul>
<h2 class="h2">Kapan memakai F4?</h2><p>Ikuti permintaan instansi atau sekolah. Bila tidak disebutkan, A4 adalah pilihan paling aman karena dipakai hampir semua printer dan portal unggah.</p>
<h2 class="h2">Membuat PDF ukuran F4</h2><ul><li>Dari Word: buka <a href="/word-ke-pdf">Word ke PDF</a> lalu pilih ukuran kertas F4 / Folio.</li><li>Dari Excel: buka <a href="/excel-ke-pdf">Excel ke PDF</a> lalu pilih F4.</li><li>Dari foto dokumen: buka <a href="/gambar-ke-pdf">Gambar ke PDF</a> lalu pilih ukuran halaman F4 / Folio.</li></ul>
<h2 class="h2">Agar cetakan tidak terpotong</h2><ol><li>Isi printer dengan kertas F4.</li><li>Di jendela cetak, pilih ukuran kertas yang sama dengan PDF. Bila F4 tidak ada, buat ukuran khusus 215 × 330 mm.</li><li>Pilih skala Ukuran sebenarnya (100%), bukan Sesuaikan halaman, agar margin tidak berubah.</li></ol>
<p><a href="/word-ke-pdf">Buka Word ke PDF</a></p>` },
};
const EMAIL = 'halo@baguspdf.com';
const missing = tools.filter(t => !P[t.id]).map(t => t.id);
if (missing.length || tools.length !== Object.keys(P).length) throw new Error('Daftar alat tidak cocok: ' + missing + ' / ' + tools.length);

// ---- aplikasi versi web: tautan asli, bukan tanda # ----
let app = src
  .replace("const AI_PROXY='';", "const AI_PROXY='/api/ai';")
  .replace(/href="#\$\{/g, 'href="/${')
  .replace(/href="#([a-z][a-z-]*)"/g, 'href="/$1"')
  .replace(/href="#"(?! data-go)/g, 'href="/"')
  .replace('location.hash.slice(1)', "(window.PAGE||'')")
  .replace("addEventListener('hashchange',show);show();", 'const pageTitle=document.title;show();document.title=pageTitle;');
if (app.includes('location.hash') || /href="#[a-z$]/.test(app)) throw new Error('Masih ada tautan #');

const CSS = `
.guide{max-width:1240px;margin:0 auto;padding:8px max(5vw,16px) 56px}.guide .in{max-width:860px;margin:0 auto}
.guide h2{font:700 24px/1.2 "Inter Tight",Inter,sans-serif;margin:34px 0 10px}.guide h3{font:600 17px/1.3 Inter,sans-serif;margin:18px 0 4px}
.guide p,.guide li{color:var(--mute);max-width:68ch}.guide .rel{display:flex;flex-wrap:wrap;gap:8px 18px;padding:0;list-style:none}
footer nav{max-width:1240px;margin:6px auto 0;display:flex;flex-wrap:wrap;gap:6px 18px}`;
const FOOT = '<nav aria-label="Informasi"><a href="/">Semua alat</a><a href="/panduan">Panduan</a><a href="/tentang">Tentang</a><a href="/kontak">Kontak</a><a href="/privasi">Kebijakan privasi</a></nav></footer>';
app = app.replace('</style>', CSS + '\n</style>').replace('</footer>', FOOT);

const head = (title, desc, url, extra = '') => `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#c8282a">
<meta property="og:type" content="website"><meta property="og:site_name" content="BagusPDF"><meta property="og:locale" content="id_ID">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">${extra}`;
const ld = o => `\n<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const setHead = (html, h) => html.replace(/<title>[^<]*<\/title>/, () => h);
const page = id => `<script>window.PAGE=${JSON.stringify(id)}</script>\n`;
const write = (f, s) => fs.writeFileSync(path.join(out, f), s);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// beranda
const list = tools.map(t => `<li><a href="/${t.id}">${esc(t.name)}</a>: ${esc(t.desc)}</li>`).join('');
const homeTitle = 'BagusPDF: Alat PDF Online Gratis Bahasa Indonesia';
const homeDesc = 'Ubah PDF, Word, Excel, dan PowerPoint, gabung, kompres, tanda tangan, dan OCR. Gratis, tanpa daftar akun, tanpa watermark.';
let home = setHead(app, head(homeTitle, homeDesc, '/', ld({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'BagusPDF', url: SITE + '/', inLanguage: 'id' })));
home = home.replace('aria-label="Kenalan dengan BagusPDF" hidden>', 'aria-label="Kenalan dengan BagusPDF">')
  .replace('<main id="app"></main>', `<main id="app"><h2 class="h1" id="alat">Pilih alat</h2><ul>${list}</ul></main>`)
  // tautan lama (#pdf-ke-word) diarahkan ke alamat baru
  .replace('<header class="top">', `<script>window.PAGE='';(h=>{if(${JSON.stringify(tools.map(t => t.id))}.includes(h))location.replace('/'+h)})(location.hash.slice(1))</script>\n<header class="top">`);
write('index.html', home);

// halaman tiap alat: tanpa bagian dan skrip 3D
const s3d = /<section class="s3d"[\s\S]*?<\/section>\n/;
const tail = /<script>\r?\n\/\* halaman depan 3D[\s\S]*?(?=<\/body>)/;
if (!s3d.test(app) || !tail.test(app)) throw new Error('Bagian 3D tidak ditemukan');
const plain = app.replace(s3d, '').replace(tail, '');
for (const t of tools) {
  const p = P[t.id], url = '/' + t.id;
  const rel = tools.filter(x => x.id !== t.id && x.g === t.g).concat(tools.filter(x => x.g !== t.g)).slice(0, 6);
  const guide = `<section class="guide"><div class="in">${p.s.length ? `<h2>Cara memakai ${esc(t.name)}</h2><ol>${p.s.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${p.q.length ? `<h2>Pertanyaan umum</h2>${p.q.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}` : ''}
<h2>Alat lainnya</h2><ul class="rel">${rel.map(r => `<li><a href="/${r.id}">${esc(r.name)}</a></li>`).join('')}</ul></div></section>`;
  const title = p.t + ' | BagusPDF';
  const data = ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'BagusPDF', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: t.name, item: SITE + url }] });
  write(t.id + '.html', setHead(plain, head(title, p.d, url, data))
    .replace('<header class="top">', () => page(t.id) + '<header class="top">')
    .replace('<main id="app"></main>', () => `<main id="app"><h1>${esc(t.name)}</h1><p class="lede">${esc(t.desc)}</p></main>\n${guide}`));
}

// halaman statis (tanpa skrip aplikasi)
const still = plain.replace(/<script[\s\S]*?<\/script>\s*/g, '');
const stat = (file, title, desc, body, extra = '') => write(file, setHead(still, head(title, desc, '/' + file.replace('.html', ''), extra)).replace('<main id="app"></main>', () => `<main id="app"><div class="tool">${body}</div></main>`));
stat('privasi.html', 'Kebijakan Privasi | BagusPDF', 'Bagaimana BagusPDF menangani file dan data Anda.', `<a class="back" href="/">← Semua alat</a><h1>Kebijakan privasi</h1><p class="lede">Terakhir diperbarui 8 Desember 2026.</p>
<h2 class="h2">File Anda</h2><p>Semua alat selain fitur AI memproses file langsung di browser Anda. File itu tidak diunggah ke server BagusPDF. Kata sandi PDF, tanda tangan, dan foto di alat Pas foto juga hanya diproses di perangkat Anda.</p>
<h2 class="h2">Fitur AI</h2><p>Saat memakai Tanya AI, Cek ejaan, atau Cek CV, isi dokumen (teks, atau gambar halaman untuk hasil scan) dan pertanyaan Anda dikirim lewat server Cloudflare ke Google Gemini. Di kotak pencarian alat, tulisan Anda bisa ikut dikirim dengan cara yang sama. Google dapat memakai data dari layanan gratisnya untuk meningkatkan produk, dan datanya dapat dilihat peninjau manusia. Jangan unggah dokumen rahasia atau data pribadi sensitif. BagusPDF tidak menyimpan isi dokumen maupun jawaban AI.</p>
<h2 class="h2">Data teknis</h2><p>Untuk membatasi penyalahgunaan AI, server menyimpan kode acak turunan dari alamat IP beserta jumlah pemakaian, lalu menghapusnya setelah pergantian hari. Cloudflare sebagai penyedia hosting memproses alamat IP dan catatan teknis kunjungan.</p>
<h2 class="h2">Pihak ketiga</h2><p>Browser Anda mengunduh huruf dari Google Fonts serta pustaka dari jsDelivr. Alat Pas foto juga mengunduh model pengenal wajah dan latar dari server Google (MediaPipe) dan Hugging Face (MODNet). Penyedia tersebut menerima alamat IP Anda, tetapi tidak menerima foto Anda. BagusPDF tidak memasang iklan, pelacak, atau cookie.</p>
<h2 class="h2">Pustaka sumber terbuka</h2><p>Dibuat dengan pdf.js, pdf-lib, docx, mammoth, pdfmake, JSZip, ExcelJS, SSF, qpdf, Tesseract.js, MediaPipe, ONNX Runtime, MODNet, dan Three.js.</p>
<h2 class="h2">Kontak</h2><p>Pertanyaan tentang privasi bisa dikirim ke <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>`);
for (const [id, g] of Object.entries(G)) stat(id + '.html', g.t + ' | BagusPDF', g.d, `<a class="back" href="/">← Semua alat</a><h1>${esc(g.t)}</h1>${g.h}`, ld({ '@context': 'https://schema.org', '@type': 'Article', headline: g.t, inLanguage: 'id', author: { '@type': 'Organization', name: 'BagusPDF' }, mainEntityOfPage: SITE + '/' + id }));
stat('panduan.html', 'Panduan PDF Bahasa Indonesia | BagusPDF', 'Kumpulan panduan singkat mengolah PDF: scan dokumen pakai HP, kompres berkas lamaran, tanda tangan, dan ukuran kertas F4.', `<a class="back" href="/">← Semua alat</a><h1>Panduan</h1><p class="lede">Langkah singkat untuk urusan dokumen sehari-hari.</p>
<ul>${Object.entries(G).map(([id, g]) => `<li><a href="/${id}">${esc(g.t)}</a><br>${esc(g.d)}</li>`).join('')}<li><a href="/e-meterai">Cara membubuhkan e-Meterai di PDF</a><br>Menyiapkan PDF dan membubuhkan e-Meterai resmi.</li></ul>`);
stat('tentang.html', 'Tentang BagusPDF', 'BagusPDF adalah kumpulan alat PDF gratis berbahasa Indonesia yang memproses file di perangkat Anda.', `<a class="back" href="/">← Semua alat</a><h1>Tentang BagusPDF</h1>
<p class="lede">Alat PDF gratis berbahasa Indonesia, untuk urusan dokumen sehari-hari.</p>
<p>BagusPDF dibuat oleh pengembang independen di Indonesia. Tujuannya sederhana: siapa pun bisa mengubah, menggabung, mengecilkan, dan menandatangani dokumen langsung dari HP atau laptop, tanpa memasang aplikasi, tanpa daftar akun, dan tanpa watermark.</p>
<h2 class="h2">Dibuat untuk kebutuhan di Indonesia</h2><p>Tersedia ukuran kertas F4/Folio, kompres sampai batas unggah portal lamaran dan CPNS, scan dokumen dari foto HP, serta panduan e-Meterai.</p>
<h2 class="h2">File Anda tetap di perangkat Anda</h2><p>Semua alat selain fitur AI bekerja di dalam browser, sehingga file tidak dikirim ke server BagusPDF. Rinciannya ada di <a href="/privasi">kebijakan privasi</a>.</p>
<h2 class="h2">Gratis</h2><p>Semua alat bisa dipakai gratis. Biaya server dan domain kelak dapat dibantu oleh iklan atau dukungan pengguna.</p>
<p>Punya saran atau menemukan masalah? <a href="/kontak">Hubungi kami</a>.</p>`);
stat('kontak.html', 'Kontak BagusPDF', 'Kirim saran, laporan masalah, atau pertanyaan tentang BagusPDF.', `<a class="back" href="/">← Semua alat</a><h1>Kontak</h1>
<p class="lede">Saran, laporan masalah, atau pertanyaan bisa dikirim lewat email.</p>
<p><a href="mailto:${EMAIL}">${EMAIL}</a></p>
<h2 class="h2">Saat melaporkan masalah</h2><ul><li>Sebutkan alat yang dipakai, misalnya Kompres PDF.</li><li>Sebutkan perangkat dan browser, misalnya iPhone dengan Safari atau Android dengan Chrome.</li><li>Jelaskan apa yang terjadi dan pesan yang muncul.</li></ul>
<p><b>Jangan lampirkan dokumen pribadi</b> seperti KTP, KK, atau dokumen rahasia. Kami tidak akan pernah meminta kata sandi atau kode OTP Anda.</p>`);
stat('404.html', 'Halaman tidak ditemukan | BagusPDF', 'Halaman tidak ditemukan.', '<h1>Halaman tidak ditemukan</h1><p><a href="/">Lihat semua alat PDF</a></p>', '\n<meta name="robots" content="noindex">');

const urls = ['/', ...tools.map(t => '/' + t.id), '/panduan', ...Object.keys(G).map(g => '/' + g), '/tentang', '/kontak', '/privasi'];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('_headers', '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n');
write('favicon.svg', (src.match(/<a class="logo"[^>]*>(<svg[\s\S]*?<\/svg>)/)[1]).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
for (const f of ['og.png', 'favicon.ico', 'favicon-96.png', 'apple-touch-icon.png', 'icon-512.png']) fs.copyFileSync(path.join(dir, f), path.join(out, f));
write('site.webmanifest', JSON.stringify({ name: 'BagusPDF', short_name: 'BagusPDF', start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#c8282a', icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] }));
console.log(`Selesai: ${tools.length} alat, ${urls.length} alamat di sitemap (${SITE})`);
