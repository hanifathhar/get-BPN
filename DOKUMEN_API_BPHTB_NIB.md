# DOKUMENTASI REST API BPHTB - CEK STATUS NIB (`/api/v1/bphtb/getStatusNIBService`)

Dokumentasi ini merinci spesifikasi endpoint `/api/v1/bphtb/getStatusNIBService` untuk pengecekan status pembayaran dan validasi BPHTB berdasarkan **NIB** dari basis data PostgreSQL (`dbbphtb`).

---

## 1. Informasi Sistem & Query Database

| Parameter | Konfigurasi / Nilai |
|---|---|
| **Endpoint** | `/api/v1/bphtb/getStatusNIBService` |
| **Method** | `POST` (JSON Body) / `GET` (Query Parameter) |
| **Database Engine** | PostgreSQL (`dbbphtb`) |
| **Tabel Utama** | `tbl_bphtb` |
| **Autentikasi** | Tanpa Autentikasi (Bebas `X-API-Key` / `Authorization`) |
| **Format Pertukaran Data** | `application/json` |

### Query SQL yang Digunakan:
```sql
SELECT status_bayar, status_berkas, verif3
FROM tbl_bphtb
WHERE TRIM(COALESCE(nib, '')) <> ''
  AND (
    TRIM(nib) = $1
    OR REPLACE(REPLACE(REPLACE(TRIM(nib), '.', ''), '-', ''), ' ', '') = $2
  )
ORDER BY id_berkas DESC
LIMIT 1;
```

### Aturan Penentuan Status:
1. Jika `NIB` tidak ditemukan di `tbl_bphtb` → `respon_code: "error"`, `STATUS: "-"`, `KETERANGAN: "NIB Tidak Ditemukan"`.
2. Jika `status_bayar = 0` → `STATUS: "T"`, `KETERANGAN: "Tidak Ditemukan Pembayaran"`.
3. Jika `status_bayar = 1` dan (`status_berkas != 5` atau `verif3 != 1`) → `STATUS: "B"`, `KETERANGAN: "Menunggu Validasi Pembayaran"`.
4. Jika `status_bayar = 1`, `status_berkas = 5`, dan `verif3 = 1` → `STATUS: "Y"`, `KETERANGAN: "Sudah Validasi Pembayaran"`.

---

## 2. Spesifikasi Request

### 2.1. Request `POST` (JSON Body)
- **URL:** `/api/v1/bphtb/getStatusNIBService`
- **Header:** `Content-Type: application/json`
- **Body:**
```json
{
  "NIB": "1378402370831"
}
```

### 2.2. Request `GET` (Query Parameter)
- **URL:** `/api/v1/bphtb/getStatusNIBService?NIB=1378402370831`

---

## 3. Struktur Response (Return)

### 3.1. Belum Ada Pembayaran (`STATUS: "T"`)
```json
{
  "result": {
    "STATUS": "T",
    "KETERANGAN": "Tidak Ditemukan Pembayaran"
  }
}
```

### 3.2. Sudah Bayar, Menunggu Validasi (`STATUS: "B"`)
```json
{
  "result": {
    "STATUS": "B",
    "KETERANGAN": "Menunggu Validasi Pembayaran"
  }
}
```

### 3.3. Sudah Bayar & Tervalidasi (`STATUS: "Y"`)
```json
{
  "result": {
    "STATUS": "Y",
    "KETERANGAN": "Sudah Validasi Pembayaran"
  }
}
```

### 3.4. NIB Tidak Ditemukan
```json
{
  "respon_code": "error",
  "STATUS": "-",
  "KETERANGAN": "NIB Tidak Ditemukan"
}
```

---

## 4. Contoh Pemanggilan

### cURL (`POST`)
```bash
curl -X POST "/api/v1/bphtb/getStatusNIBService" \
  -H "Content-Type: application/json" \
  -d '{"NIB": "1378402370831"}'
```

### JavaScript (`fetch`)
```javascript
const response = await fetch("/api/v1/bphtb/getStatusNIBService", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ NIB: "1378402370831" })
});
const data = await response.json();
console.log(data);
```
