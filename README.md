# Penerjemah Suara Inggris ↔ Indonesia

Aplikasi web statis: bicara atau ketik, lalu baca dan dengarkan terjemahannya.

## Fitur
- Dua arah: Inggris ↔ Indonesia
- Per kalimat: diterjemahkan langsung setiap ada jeda bicara
- Per paragraf: diterjemahkan setelah selesai
- Suara bisa dinyalakan atau dimatikan

## Menjalankan di komputer
    python3 -m http.server 8000
Lalu buka http://localhost:8000 di Chrome atau Edge.

## Online dengan GitHub Pages
1. Buat repository baru (Public) di GitHub.
2. Pilih **Add file > Upload files**, unggah semua file di folder ini, lalu **Commit**.
3. Buka **Settings > Pages**.
4. Source: **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu **Save**.
5. Tunggu beberapa menit. Alamatnya: https://NAMAAKUN.github.io/NAMAREPO/

## Catatan
- Terjemahan memakai MyMemory API gratis: 500 byte per permintaan dan sekitar 5.000 karakter per hari tanpa daftar.
- Teks dikirim ke MyMemory, dan suara dapat diproses oleh layanan milik pembuat browser. Jangan dipakai untuk informasi rahasia.
