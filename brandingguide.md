# JAIS Integriti - Branding & Styling Guide

Dokumen ini berfungsi sebagai panduan rujukan visual kekal untuk sebarang penambaikan atau lelaran (iterations) pada sistem pintar **JAIS Integriti**.

---

## 1. Tipografi & Fon (Typography & Fonts)

Sistem ini hanya menggunakan **dua (2) jenis fon** untuk memastikan kebersihan, kebolehbacaan maksimum, dan kekemasan korporat premium:

*   **Fon Utama (Primary Font):** `Plus Jakarta Sans`
    *   Digunakan untuk semua teks umum, label, butang, borang, dan elemen navigasi.
    *   Warna lalai: kelabu gelap (`text-slate-850`, `text-slate-900`) untuk kontras tinggi yang sihat bagi mata.
*   **Fon Digit/Siri (Secondary Monospaced Font):** `JetBrains Mono` ("Digit-like")
    *   Digunakan secara khusus untuk **Nombor Siri**, **No Rujukan Kes**, status log teknik, kod rujukan, tarikh aduan, dan semua paparan angka kuantitatif.
    *   Membantu membezakan data berstruktur daripada teks biasa dengan rupa ala lejar/teknikal.

---

## 2. Struktur Saiz Fon Utama (Standard Font Sizes)

Penyelarasan saiz teks adalah mandatori bagi mengelakkan kekacauan visual:

1.  **Ibadah & Kandungan Ringkas (Body / Content):** `10pt` (setara dengan `13px` - `14px`, atau kelas Tailwind `text-xs md:text-sm`).
    *   Digunakan untuk semua huraian, jadual data, teks borang, butiran OKA, penerangan langkah rujukan kes, dan log aktiviti.
2.  **Tajuk Masukan Besar (Entry Titles / Section Headers):** `14pt` (setara dengan `18px` - `19px`, atau kelas Tailwind `text-lg font-black` atau `text-base font-extrabold`).
    *   Digunakan untuk tajuk entri individu kes, tajuk borang penambahan, tajuk modal, dan pengepala seksyen utama jadual/lejar.
3.  **Tajuk Info Grafik Bento (Bento Infographic Titles):** `16pt` (setara dengan `21px` - `22px`, atau kelas Tailwind `text-xl font-black` atau `text-[21px] font-black`).
    *   Digunakan khas untuk tajuk status utama di Bento Cards, jumlah keseluruhan, atau statistik kad besar.

---

## 3. Kekemasan Paparan Peranti Mudah Alih (Mobile View)

Bahan susun atur (layouts) pada peranti mudah alih mestilah dioptimumkan sepenuhnya:
*   **Pengurangan Ruang Sisi (Padding/Margin):** Sentiasa gunakan `px-3 py-2.5` atau `gap-2` untuk skrin mudah alih (`sm:` ke bawah) bagi mengekalkan kawasan paparan kandungan yang luas dan mengelakkan teks dipotong secara agresif.
*   **Grid Responsif Bento:** Grid status status bento pada peranti mudah alih memaparkan 2 lajur dan beralih ke susunan yang selesa pada skrin kecil bagi mengelakkan kesesakan teks.
*   **Touch Targets:** Butang kawalan (tutup, kemas kini, pilihan) dikekalkan sekurang-kurangnya bersaiz minimum sentuhan jari 44px dengan maklum balas visual yang ceria.
