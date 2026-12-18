# CONTEXT: REDESIGN & REBRANDING SAPAPUBLIK (TECHCOMFEST 2027)

## 1. IDENTITAS & TUJUAN PROYEK
- **Nama Aplikasi:** SapaPublik — Sistem Aspirasi & Pelayanan Publik
- **Sub-Tema Lomba:** Smart Governance & Public Service (SDG 16: Transparansi, Akuntabilitas, & Efisiensi Pelayanan Publik).
- **Aset Visual:**
  - Logo Utama: `./SAPAPUBLIK_LOGO.png`
  - Favicon Tab Browser: `./SAPAPUBLIK_FAVICON.png`
  - Avatar Chatbot: `./SAPAPUBLIK_BOT.png`

## 2. DESIGN SYSTEM (REFERENSI: JAKI JAKARTA KINI + GOV.UK)
- **Palet Warna (`:root` Tokens):**
  - `--color-primary: #0F4C81;` (Deep Civic Blue)
  - `--color-secondary: #0D7F75;` (Modern Governance Teal)
  - `--color-accent: #00A8E8;` (Bright Sky Cyan)
  - `--color-highlight: #F5A623;` (Warm Action Orange)
  - `--color-bg: #F8FAFC;` (Slate 50)
  - `--color-surface: #FFFFFF;` (Card Surface)
  - `--color-border: #E2E8F0;`
  - `--color-text-main: #0F172A;`
  - `--color-text-muted: #475569;`
  - Semantic Status: `--status-done: #10B981;`, `--status-process: #F59E0B;`, `--status-new: #3B82F6;`, `--status-reject: #EF4444;`
- **Tipografi:** Google Fonts `Plus Jakarta Sans` (headings) dan `Inter` (body & `tabular-nums` untuk statistik/kode tiket).
- **Arah Visual:** Clean Civic-Tech Light Mode, kartu layanan cepat (*Quick Action Cards*) ala JAKI dengan radius `16px`, *subtle border*, tanpa gambar latar penuh yang ramai (`PINTAR_FAQ_BG.jpg`, `PINTAR_LOGIN_BG.jpg`, `BG_LOGIN.png`).

## 3. ARSITEKTUR BACKEND (WAJIB DIPERTAHANKAN)
- **Supabase (`@supabase/supabase-js@2`):** Tabel `profiles`, `tickets`, `ticket_history`, `feedback`; RPC `cancel_own_ticket`; Storage Buckets `ticket-evidence` & `ticket-results`; Realtime `postgres_changes` pada tabel `tickets`.
- **AI Chatbot:** Endpoint `POST /api/chat` (`api/chat.py` & `ai_server.py`) dengan payload `{ prompt, userName }` dan response `{ reply, source }`.
- **Peta & Kamera:** Leaflet.js + OpenStreetMap + Nominatim + WebRTC `getUserMedia` + Canvas Watermark.

## 4. ATURAN KETAT UNTUK AI AGENT (GUARDRAILS)
1. **ZERO-COMMENT POLICY:** Dilarang keras menulis komentar kode (`//`, `/* */`, `<!-- -->`, `#`) dalam bentuk apa pun di seluruh file HTML, CSS, JS, dan Python.
2. **DOM CONTRACT PROTECTION:** Jangan mengubah, menghapus, atau mengganti nama atribut `id`, `name`, maupun `data-*` yang direferensikan oleh `auth.js` dan `script.js`.
3. **TOKEN EFFICIENCY:** Dilarang membaca penuh `script.js` (~3.146 baris) sekaligus. Gunakan pencarian teks (`grep`) untuk menargetkan string atau selector spesifik saja.