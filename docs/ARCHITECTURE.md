# Arsitektur Ketahanan Perubahan Struktur Organisasi (Charter Versioning Engine)

## Masalah Klasik Aplikasi Tata Kelola Enterprise
Jika aplikasi mengikat skor asesmen COBIT 2019 dan tiket CAPA secara kaku ke `org_unit_id` atau kode statis departemen, maka setiap kali terbit keputusan restrukturisasi organisasi yang memecah, menggabung, atau memindahkan departemen:
- Tren histori kematangan antar-semester terputus.
- Tiket CAPA kehilangan pemilik (*orphaned*).

## Solusi 3 Lapis pada Governin
1. **`OrgStructureVersion` (Temporal Org Tree)**: Membungkus bagan organisasi berdasarkan nomor piagam keputusan (contoh: `SK-DIR/010/IX/2026` vs versi struktur berikutnya).
2. **`FunctionalScope` (`FUNC_*` — Permanent Process Anchor)**: 15 kapabilitas bisnis/TI permanen (seperti `FUNC_DATA_GOV`, `FUNC_PKI_TRUST`, `FUNC_INFRA_SEC_SOC`, `FUNC_PROD_PORTFOLIO`) yang menjadi jangkar sejati kuesioner COBIT 2019 dan tiket CAPA.
3. **`OrgFunctionalMandate` & `OrgUnitLineage`**: Menghubungkan unit kerja pada struktur aktif ke satu atau lebih `FunctionalScope`.
