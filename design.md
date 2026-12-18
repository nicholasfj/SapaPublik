# DESIGN.md SapaPublik

Dokumen acuan desain untuk SapaPublik (portal layanan publik: pengaduan, perizinan, verifikasi bansos).

## 3. Design Tokens

```css
:root {
  --color-primary: #0F4C81;
  --color-primary-hover: #0B3B66;
  --color-secondary: #1D63B8;
  --color-accent: #00A8E8;

  --color-bg: #F8FAFC;
  --color-surface: #FFFFFF;
  --color-border: #E2E8F0;
  --color-border-strong: #CBD5E1;

  --color-text: #0B1B2E;
  --color-text-muted: #475569;
  --color-text-on-dark: #F8FAFC;
  --color-text-on-dark-muted: #CBD5E1;

  --color-dark: #0A2540;

  --color-success: #15803D;
  --color-success-bg: #DCFCE7;
  --color-danger: #B91C1C;
  --color-danger-bg: #FEE2E2;
  --color-progress: #B45309;
  --color-progress-bg: #FEF3C7;
  --color-new: #0369A1;
  --color-new-bg: #E0F2FE;
  --color-neutral: #475569;
  --color-neutral-bg: #E2E8F0;

  --font-heading: "Plus Jakarta Sans", system-ui, sans-serif;
  --font-body: "Inter", system-ui, sans-serif;

  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 999px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 72px;
  --space-9: 112px;

  --shadow-float: 0 8px 24px rgba(10, 37, 64, 0.12);
  --focus-ring: 0 0 0 3px rgba(29, 99, 184, 0.45);

  --touch-min: 44px;
  --container: 1120px;
}
```

## 6. Komponen

- **Tombol:** Utama di latar terang memakai `--color-primary` teks putih; utama di latar gelap (`--color-dark`) memakai `--color-surface` teks `--color-primary`. Tinggi minimum `--touch-min` (44px). Tidak ada tombol kuning atau amber. Tombol batal atau alternatif diletakkan sebelum tombol utama.
- **Input & form:** Tombol kirim tidak pernah dinonaktifkan karena validasi. Validasi berjalan saat blur dan saat kirim dengan ringkasan error di atas form, pesan inline di bawah field, dan fokus ke field pertama yang salah. Saat proses berjalan, tombol menampilkan `aria-busy="true"` dengan spinner kecil dan teks status ("Sedang masuk", "Mengirim laporan"). Field kata sandi memiliki tombol lihat/sembunyikan, dan login menyediakan "Lupa kata sandi" (`resetPasswordForEmail`) serta "Butuh bantuan?" menuju FAQ. Autofill browser disamakan dengan token via `:-webkit-autofill`.
- **Kartu layanan (tiket berlubang):** Pengaduan infrastruktur dibuat lebih besar dari dua kartu lainnya. Label menggunakan "Ditangani dalam" dan "Siapkan". Teks minimal 14px dan chip kode tiket minimal 13px.
- **Strip transparansi (SDG 16):** Satu baris berisi 4 metrik tanpa ikon, label 14px, angka minimal 40px: Laporan masuk, Laporan selesai, Rata-rata waktu penanganan, Kepuasan warga (skor 1 sampai 5) dengan tooltip keyboard. Wajib memiliki 4 kondisi: memuat (skeleton), kosong, gagal (dengan tombol Muat ulang), dan siap (dengan `aria-live="polite"` "Diperbarui {tanggal dan jam WIB}"). Badge "Data contoh" 13px hanya tampil bila angka belum berasal dari Supabase.
- **Aksi portal warga & panel admin (Warn, but Recover):**
  - Pembatalan laporan warga menyebut kode tiket dan akibatnya, fokus awal pada "Kembali", tombol bahaya "Batalkan laporan". Pada status `Sedang Diproses`, tombol tampil nonaktif dengan penjelasan `aria-describedby`.
  - Hapus berita berjalan tertunda 10 detik dengan toast "Berita dihapus" dan tombol "Urungkan" (tidak merebut fokus, dapat ditutup, berhenti hitung mundur saat dihover/difokus).
  - Tombol admin (Hapus selesai, Hapus semua, Backup) disembunyikan untuk petugas non-admin. Hapus selesai/semua menyebut jumlah tiket terdampak serta rujukan berita/ulasan dan menawarkan "Unduh backup JSON".
  - Tolak dan Selesai mewajibkan catatan dengan keterangan "Alasan ini akan terlihat di halaman tiket warga." dan pesan sukses spesifik per kode tiket.

## 9. Suara & copywriting

- Sapaan konsisten menggunakan "Anda" di seluruh produk.
- Huruf kapital hanya di awal kalimat dan nama diri (termasuk judul, tombol, label). Tanpa titik di akhir judul, tombol, dan label.
- Tidak ada tanda hubung panjang atau tanda hubung sedang di teks UI. Gunakan titik, koma, atau titik dua.
- Tidak ada kalimat promosi, penebalan hiasan, emoji, atau kalimat konfirmasi "Apakah Anda yakin?".
- Empat tahap proses seragam di kartu hero dan Cara kerja: `Laporan diterima`, `Verifikasi petugas`, `Penanganan lapangan`, `Selesai`.
