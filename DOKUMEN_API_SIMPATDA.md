# DOKUMENTASI REST API SIMPATDA (STS MINERAL / PEMBUATAN STS)

Dokumentasi ini merinci informasi koneksi basis data MySQL SIMPATDA, query SQL yang digunakan, spesifikasi autentikasi header, format request body, struktur response (sukses maupun error), serta contoh implementasi (cURL, JavaScript Fetch, PHP, Python).

---

## 1. Informasi Koneksi Database SIMPATDA

Layanan API ini terhubung langsung ke basis data **MySQL** (`dbsimpatda`).

| Parameter | Konfigurasi / Nilai |
|---|---|
| **Database Engine** | MySQL |
| **Host** | `103.167.12.55` |
| **Nama Database** | `dbsimpatda` |
| **Username** | `prg#s3rv3r#pro` |
| **Password** | `s3rv3r#2025%route.&` |
| **Tabel Utama** | `tr_tetap` (`a`), `skp_mineral` (`b`) |
| **Metode Autentikasi API** | Header `x-api-key` + `Authorization` (Basic Auth) |
| **Format Pertukaran Data** | `application/json` |

---

## 2. Query Database yang Digunakan

Query SQL yang dieksekusi untuk memverifikasi status STS berdasarkan `no_sts_kab`:

```sql
SELECT a.*
FROM tr_tetap a
INNER JOIN skp_mineral b ON a.no_sts = b.no_sts
WHERE a.verif = '0'
  AND b.no_sts_kab = :nosts_kab;
```

### Logika Validasi pada Sistem:
1. Mengecek kecocokan header `x-api-key` dan `Authorization`.
2. Jika autentikasi valid, sistem menjalankan query ke tabel `tr_tetap` dan `skp_mineral` berdasarkan `b.no_sts_kab = $nosts_kab` dan `a.verif = '0'`.
3. Jika baris ditemukan:
   - Apabila `verif == '0'`, mengembalikan status sukses beserta `no_sts`.
   - Apabila `verif != '0'`, mengembalikan pesan bahwa STS sudah dibayar.
4. Jika baris tidak ditemukan, mengembalikan pesan gagal membuat STS.

---

## 3. Spesifikasi Endpoint REST API

- **URL:** `/api/v1/simpatda/getOPSENMBLB`
- **Method:** `POST`
- **Content-Type:** `application/json`

### 3.1. Request Headers (Wajib)

| Header | Nilai | Keterangan |
|---|---|---|
| `Content-Type` | `application/json` | Format payload request |
| `x-api-key` | `tapsel123` | Kunci akses API SIMPATDA |
| `Authorization` | `Basic YXBpLXBhZGw6JGltNGx1bmd1TlBAREw=` | Token otorisasi Basic Auth |

### 3.2. Request Body (Raw JSON)

| Parameter | Tipe | Wajib | Keterangan | Contoh |
|---|---|---|---|---|
| `nosts_kab` | String | Ya | Nomor STS Kabupaten (`skp_mineral.no_sts_kab`) | `""` |
| `nominal` | Number | Ya | Nominal tagihan / pembayaran | `150000` |
| `timestamp` | String / Number | Opsional | Timestamp permintaan | `"2026-12-08 10:00:00"` |
| `tgl_bayar` | String | Opsional | Tanggal pembayaran | `"2026-12-08"` |
| `tahun` | Number / String | Opsional | Tahun pajak / ketetapan | `2026` |

#### Contoh Request Body:
```json
{
  "nosts_kab": "129641111062025110939",
  "nominal": 150000,
  "timestamp": "2026-12-08 10:00:00",
  "tgl_bayar": "2026-12-08",
  "tahun": 2026
}
```

> **Catatan Implementasi PHP:** Pada script PHP saat ini parameter dibaca dari `$_POST['nosts_kab']` dan `$_POST['nominal']`. Jika klien mengirim payload raw `application/json`, pastikan server PHP membaca `json_decode(file_get_contents('php://input'), true)` (atau klien mengirim menggunakan `application/x-www-form-urlencoded` / `multipart/form-data`).

---

## 4. Struktur Response

### 4.1. Response Berhasil (`verif == '0'`)
```json
{
  "success": "true",
  "message": "Berhasil Membuat STS 129641111062025110939",
  "data": {
    "no_sts": "129641111062025110939"
  }
}
```

### 4.2. Response STS Sudah Dibayar (`verif != '0'`)
```json
{
  "message": "Maaf, STS ini sudah di bayar"
}
```

### 4.3. Response Data Tidak Ditemukan / Input Tidak Valid
```json
{
  "message": "Gagal Membuat STS, Silahkan Periksa Lagi Inputan Anda"
}
```

### 4.4. Response Autentikasi Gagal (`x-api-key` atau `Authorization` Salah)
```json
{
  "message": "Akses API di Tolak"
}
```

---

## 5. Contoh Pemanggilan (Code Examples)

### 5.1. cURL
```bash
curl -X POST "http://<host-endpoint>" \
  -H "Content-Type: application/json" \
  -H "x-api-key: tapsel123" \
  -H "Authorization: Basic YXBpLXBhZGw6JGltNGx1bmd1TlBAREw=" \
  -d '{
    "nosts_kab": "129641111062025110939",
    "nominal": 150000,
    "timestamp": "2026-12-08 10:00:00",
    "tgl_bayar": "2026-12-08",
    "tahun": 2026
  }'
```

### 5.2. JavaScript (Fetch)
```javascript
const response = await fetch("http://<host-endpoint>", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": "tapsel123",
    "Authorization": "Basic YXBpLXBhZGw6JGltNGx1bmd1TlBAREw="
  },
  body: JSON.stringify({
    nosts_kab: "129641111062025110939",
    nominal: 150000,
    timestamp: "2026-12-08 10:00:00",
    tgl_bayar: "2026-12-08",
    tahun: 2026
  })
});

const data = await response.json();
console.log(data);
```

### 5.3. PHP (cURL)
```php
<?php
$url = "http://<host-endpoint>";
$payload = [
    "nosts_kab" => "129641111062025110939",
    "nominal"   => 150000,
    "timestamp" => "2026-12-08 10:00:00",
    "tgl_bayar" => "2026-12-08",
    "tahun"     => 2026
];

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Content-Type: application/json",
    "x-api-key: tapsel123",
    "Authorization: Basic YXBpLXBhZGw6JGltNGx1bmd1TlBAREw="
]);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));

$response = curl_exec($ch);
curl_close($ch);

$result = json_decode($response, true);
print_r($result);
```

### 5.4. Python (`requests`)
```python
import requests

url = "http://<host-endpoint>"
headers = {
    "Content-Type": "application/json",
    "x-api-key": "tapsel123",
    "Authorization": "Basic YXBpLXBhZGw6JGltNGx1bmd1TlBAREw="
}
payload = {
    "nosts_kab": "129641111062025110939",
    "nominal": 150000,
    "timestamp": "2026-12-08 10:00:00",
    "tgl_bayar": "2026-12-08",
    "tahun": 2026
}

response = requests.post(url, json=payload, headers=headers)
print(response.json())
```
