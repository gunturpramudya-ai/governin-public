# GOVERNIN — Enterprise COBIT 2019 Governance & Assurance Suite

**Full-Stack IT Governance, Risk & Compliance (GRC) Platform** berbasis **COBIT 2019 & ISO/IEC 330xx** dengan kalkulator **Design Factors (DF1–DF9)**, meja kerja wawancara **Capability Level 0–5**, **S3 Evidence Vault bersegel `SHA-256`**, **PostgreSQL WORM Audit Trail**, dan generator **Berita Acara Asesmen A4**.

> **Catatan Data Sandbox**: Seluruh struktur organisasi (*PT Nusantara Digital Tbk — SK-DIR/010/IX/2026*), 17 akun departemen, dan angka skor awal pada repositori ini merupakan **data simulasi fiktif (*synthetic sandbox*)** untuk keperluan demonstrasi arsitektur.

---

## Pembaruan Utama Governin v4.0 (UX, Information Architecture & Accessibility Overhaul)

- **Navigasi Adaptif 4 Kategori (`AppShell.tsx` & `src/lib/ux-helpers.ts`)**: Mengelompokkan 12 menu ke dalam 4 bagian fungsional (*Ringkasan & Unit Kerja*, *Asesmen & Tindak Lanjut*, *Konfigurasi Tata Kelola*, dan *Referensi & Kepatuhan*) dengan prioritas otomatis *Workspace Unit Saya* bagi responden unit kerja, *Skip-to-Content*, dan status sinkronisasi PostgreSQL.
- **Proteksi Konfirmasi & Komponen UI Konsisten (`src/components/ui/*`)**: Menambahkan `ConfirmDialog` pada tindakan destruktif/kritikal (*Reset Baseline*, hapus butir pertanyaan, kunci periode semester, hapus unit SKEP, dan penimpaan target), `ModalDialog` beraksesibilitas (`Escape`, `aria-modal`), `PageHeader`, `EmptyState`, dan `Skeleton`.
- **Peningkatan Alur Kerja Utama**: Pelacak perubahan draf survei (*dirty count*) & laci lipat Tupoksi pada `/my-unit`, input numerik langsung & navigasi *Prev/Next* objektif pada `/workbench`, filter tenggat *overdue* & papan 3-kolom responsif pada `/capa`, serta validasi klien sebelum unggah pada `EvidenceUploaderPanel`.

## Pembaruan Utama Governin v3.9

- **Manajemen Periode / Kampanye Asesmen Semester (`/campaigns` & `/api/campaigns`)**: Mendukung pengelolaan siklus asesmen antar-semester (misalnya *Semester II-2026* vs *Semester I-2027*), penguncian periode arsip (*read-only*), pemilihan periode aktif, serta matriks perbandingan kenaikan skor verifikasi dan *Capability Level* per objektif COBIT 2019.

## Pembaruan Utama Governin v3.8

- **Editor Bank Pertanyaan COBIT 2019 Mandiri di Web (`/question-bank` & `/api/question-bank`)**: Memungkinkan operator tata kelola (`GPO` / `GRC`) menambah butir pertanyaan kuesioner/wawancara baru, mengubah pertanyaan yang sudah ada, memilih dari **40 objektif resmi COBIT 2019**, memetakan ke unit kerja & jangkar fungsional, serta mengelola *checklist* bukti langsung dari aplikasi dengan penyimpanan permanen ke PostgreSQL dan pencatatan di `AuditLog`.

## Fitur Arsitektural Utama

1. **COBIT 2019 Design Factors & Target Studio (`/design-factors`)**:
   - Menghitung skor kepentingan relatif (`-100` s.d. `+100`) menggunakan parameter strategi, profil risiko, lanskap ancaman siber, kepatuhan regulasi, model *sourcing*, dan metode kerja *Agile* untuk merekomendasikan **Target Capability Level (Level 1 s.d. Level 5)**.
2. **Unit-First Split-Screen Interview Workbench (`/workbench`)**:
   - Pilih unit kerja sasaran terlebih dahulu, lalu evaluasi kesiapan proses menggunakan skala **ISO/IEC 330xx (`N–P–L–F`)**, bobot **40% Keberadaan SOP + 60% Konsistensi Bukti**, serta pengunci gerbang sekuensial (**Level 0 *Incomplete* s.d. Level 5 *Optimizing***).
3. **Tamper-Evident S3 Evidence Vault (`/evidence-vault`)**:
   - Unggah berkas fisik PDF/Gambar ke penyimpanan objek S3 (*SeaweedFS S3*) menggunakan tanda tangan kriptografis **AWS Signature V4 (`AWS4-HMAC-SHA256`)** disertai validasi *checksum* `SHA-256` *end-to-end* dan fitur *Live Re-Hash*.
4. **Decoupled Org-Charter Re-Org Engine (`/org-map`)**:
   - Memisahkan versi piagam struktur organisasi dari 15 jangkar kapabilitas fungsional (`FUNC_*`) sehingga kuesioner COBIT 2019 dan tiket **CAPA** otomatis mengikuti perpindahan mandat saat terjadi re-organisasi tanpa kehilangan histori.
5. **Immutable PostgreSQL Audit Trail & Berita Acara A4 (`/audit-trail` & `/berita-acara`)**:
   - Tabel `AuditLog` dilindungi *database trigger* `BEFORE UPDATE OR DELETE` (*Write-Once-Read-Many* / WORM), dilengkapi generator dokumen **Berita Acara Asesmen A4** bersegel `SHA-256`.

---

## Menjalankan dengan Docker Compose (Out-of-the-Box)

```bash
cp .env.example .env
docker compose up --build -d
docker compose exec web npx prisma db push
docker compose exec web npm run db:seed
docker compose exec web npm test
```

- **Aplikasi Web**: `http://localhost:3000/login`
  - Akun Operator Utama GRC: ketik Kode Unit **`GRC`** (atau `grc@nusantaradigital.example`)
  - Akun Unit Lainnya: `SEC`, `PKI`, `ARC`, `QAE`, `DEV`, `DLV`, `TRB`, `ENT`, `PUB`, `MKT`, `PRT`, `SME`, `DIR`
  - Kata Sandi Demo Sandbox: **`DemoGov#2026`**
- **S3 Object Browser**: `http://localhost:9001/buckets/cobit-evidence-vault/`

---

## Pluggable Local Organization Profile (`org-profile.local.json`)

Repositori publik ini dirancang dengan arsitektur **Single Codebase + Pluggable Profile**:
- **Tanpa berkas lokal (Default di GitHub Public & CI)**: Otomatis menjalankan profil sandbox publik (*PT Nusantara Digital Tbk* — Kode Otoritas `GRC`, Sandi `DemoGov#2026`).
- **Dengan `org-profile.local.json` di Root Proyek (Dev Lokal Internal)**: Taruh berkas `org-profile.local.json` (otomatis dikecualikan oleh `.gitignore` dan diverifikasi oleh `npm run check:public-safety`), maka seluruh kode unit, akun login, struktur organisasi, tupoksi, dan kop Berita Acara otomatis mengikuti profil internal Anda saat `npm run dev` atau `docker compose up --build -d` dijalankan.
