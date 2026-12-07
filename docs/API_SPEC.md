# Spesifikasi REST API Inti (Governin Public Edition v3.6)

## 1. Modul Evidence Vault S3 & Verifikasi SHA-256
- `GET /api/evidence` — Daftar berkas bukti fisik beserta ringkasan penyimpanan S3.
- `POST /api/evidence` (`multipart/form-data`) — Unggah PDF/PNG/JPG/WEBP/DOCX/XLSX (maks. 15 MB) ke bucket `cobit-evidence-vault` dengan validasi hash `SHA-256` *end-to-end*.
- `GET /api/evidence/[id]/download` — Aliran unduhan/pratinjau berkas dari S3 lengkap dengan header `X-Evidence-SHA256`.
- `POST /api/evidence/[id]/verify` — Hitung ulang `SHA-256` langsung dari objek S3 untuk membuktikan integritas berkas (`intact: true/false`).

## 2. Sinkronisasi Multi-User PostgreSQL & Live WORM AuditLog
- `GET /api/state` & `POST /api/state/sync` — Sinkronisasi multi-user untuk survei departemen, skor wawancara Level 2–5, *Design Factors*, piagam organisasi, dan CAPA.
- `GET /api/audit-logs` & `POST /api/audit-logs` — Penelusuran jejak audit & uji ketahanan *trigger* WORM PostgreSQL (`trg_audit_log_immutable`).

## 3. Berita Acara Resmi & Segel Integritas SHA-256
- `GET / POST / PATCH /api/berita-acara` — Penerbitan, penguncian *snapshot* rapor kapabilitas A4, dan *counter-sign* persetujuan unit kerja.
