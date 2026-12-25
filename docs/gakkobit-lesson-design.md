# Design System & HTML Style Guide (`design.md`)

Dokumen ini berisi standar visual, token warna, tipografi, aturan semantik elemen, responsivitas, dan blok komponen dasar HTML untuk penyusunan materi pembelajaran. Gaya desain ini menggunakan pendekatan **Warm Editorial Minimalism** dengan _inline CSS_ penuh agar mudah dipindahkan ke berbagai platform (LMS, CMS, atau _rich-text editor_) dan aman terhadap _HTML sanitizer_ (seperti DOMPurify) tanpa bergantung pada _stylesheet_ eksternal maupun `<style>` tag.

---

## 1. Prinsip Desain & Aturan Utama

- **Inline-Style Portability:** Seluruh gaya ditulis langsung pada atribut `style="..."` di setiap elemen HTML[cite: 1].
- **Zero-Margin Headings:** Seluruh elemen heading (`<h2>`, `<h3>`, `<h4>`) **wajib** memiliki deklarasi `margin: 0` (atau `margin: 0 0 [bottom] 0` jika membutuhkan jarak bawah)[cite: 1]. Jangan pernah mengandalkan _default margin_ dari browser, dan gunakan `padding` yang simetris/penuh pada kontainer pembungkusnya.
- **Semantic `<p>` for Sentences, Card Japanese Words & Example Headers vs. `<span>` for Labels/Badges:**
  - **Kalimat Utuh (`<p>`):** Seluruh kalimat penjelasan, pengantar materi, maupun kalimat catatan pengecualian/aturan **wajib menggunakan elemen `<p>`**[cite: 1].
  - **Kata Hiragana, Kanji & Katakana di Dalam Kartu (`<p>`):** Setiap kata atau kosakata bahasa Jepang (Hiragana, Kanji, maupun Katakana — seperti `にまんごせん` pada kartu kosakata, serta arti & teks target `17 Agustus` / `8月17日` pada header contoh penerapan) **wajib menggunakan elemen `<p>`** (dengan `<ruby>` dan `<rt>` di dalamnya bila memiliki furigana). Pada sub-kartu pecahan rumus, bungkus `<strong>` dengan `<p style="margin:0">`. Selalu sertakan deklarasi `margin` secara eksplisit (misalnya `margin: 0 0 0.35rem 0`, `margin: 0 0 0.5rem 0`, atau `margin:0`) agar _default margin_ `<p>` dari browser tidak merusak tata letak kartu.
  - **Label, Romaji, Badge, Rumus Inti & Operator (`<span>` / `<strong>` / `<div>`):** **Dilarang menggunakan elemen `<p>`** untuk label kartu, arti/angka singkat kartu kosakata, teks romaji, _badge_/_pill_ cara baca, rumus inti pada kotak rumus (`<strong>`), simbol operator (`+`, `=`), maupun label atas dan bacaan/arti bawah pada sub-kartu pecahan rumus. Gunakan kombinasi `<span>`, `<div>`, dan `<strong>` sesuai contoh struktur komponen.
- **No Tables for Theory/Examples:** **Dilarang menggunakan elemen `<table>`** untuk menampilkan kosakata, daftar aturan, atau contoh penerapan teori. Semua contoh penerapan dan rincian struktur harus disajikan menggunakan komponen berbasis kartu (_Card Grid_ atau _Theory Application Card_) agar tetap rapi dan responsif di layar ponsel.
- **Max 2-Column Card Layout:** Tata letak grid untuk kartu kosakata maupun contoh penerapan dibatasi **maksimal 2 kolom** pada layar desktop/tablet (`flex: 1 1 45%; min-width: 200px`), yang otomatis turun menjadi **1 kolom** pada layar mobile.
- **High-Contrast Framing & Layered Warm Surfaces:** Setiap bagian utama (`<section>`) dibatasi garis tepi gelap (`#2A0E16`) dengan latar belakang putih (`#FFFFFF`), dengan hierarki konten yang dibentuk melalui gradasi permukaan hangat (`#FFFFFF` → `#F6EEEA` → `#EDDCD4` → `#2A0E16`) tanpa menggunakan _box-shadow_[cite: 1].

---

## 2. Palet Warna (Color Tokens)

### A. Latar Belakang (Surfaces)

| Peran                       | Hex Code (Token Sumber)  | Penggunaan                                                                        |
| :-------------------------- | :-------- | :-------------------------------------------------------------------------------- |
| **Primary Surface**         | `#FFFFFF` (Putih) | Kontainer bagian utama (`<section>`). **Wajib** menggunakan warna putih (`#FFFFFF`)[cite: 1]. |
| **Soft Canvas Surface**     | `#F6EEEA` (`--dusk-100`) | Kontainer contoh penyusunan/penerapan dan sub-kartu pecahan rumus.                |
| **Secondary Surface**       | `#F6EEEA` (`--dusk-100`) | Kartu kosakata, kotak rumus utama, dan sub-kartu materi[cite: 1].                 |
| **Highlight Surface**       | `#EDDCD4` (`--dusk-200`) | Kotak sorotan (_callout_), pembungkus rumus pecahan, dan _badge_/_pill_[cite: 1]. |
| **Inverted Result Surface** | `#2A0E16` (`--palette-plum`) | Kartu hasil akhir (_output_) pada komponen simulasi penyusunan rumus.             |

### B. Garis Tepi (Borders)

| Peran                | Hex Code (Token Sumber)  | Spesifikasi | Penggunaan                                                               |
| :------------------- | :-------- | :---------- | :----------------------------------------------------------------------- |
| **Primary Border**   | `#2A0E16` (`--palette-plum`) | `1px solid` | Bingkai luar `<section>`[cite: 1].                                       |
| **Secondary Border** | `#EDDCD4` (`--dusk-200`) | `1px solid` | Bingkai kartu kosakata dan kotak rumus (`#F6EEEA`)[cite: 1].             |
| **Soft Card Border** | `#EDDCD4` (`--dusk-200`) | `1px solid` | Bingkai kartu pecahan rumus di atas permukaan `#F6EEEA`.                 |
| **Highlight Border** | `#C2CCD5` (`--dusk-300`) | `1px solid` | Bingkai kotak sorotan dan pembungkus rumus pecahan (`#EDDCD4`)[cite: 1]. |
| **Inverted Border**  | `#4A3038` (`--dusk-700`) | `1px solid` | Bingkai kartu hasil akhir (`#2A0E16`).                                   |

### C. Teks & Aksen (Typography & Accents)

| Peran               | Hex Code (Token Sumber)                          | Penggunaan                                                                                                                    |
| :------------------ | :-------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| **Heading Primary** | `#2A0E16` (`--palette-plum`) | Judul bagian (`<h2>`, `<h3>`, `<h4>`), teks Hiragana/Kanji/Katakana utama pada kartu (`<p>`), dan judul rumus[cite: 1].       |
| **Strong Emphasis** | `#2A0E16` (`--palette-plum`) | Arti utama pada kartu, rumus inti, kata kunci tebal (`<strong>`), dan Kanji contoh[cite: 1].                                  |
| **Body Primary**    | `#41262D` (`--dusk-800`) | Teks kalimat/paragraf penjelasan utama (`<p>`)[cite: 1].                                                                      |
| **Body Secondary**  | `#4A3038` (`--dusk-700`) | Teks romaji (_italic_), label kartu pecahan, simbol operator (`+`, `=`), dan kalimat di dalam kotak sorotan (`<p>`)[cite: 1]. |
| **Brand Accent**    | `#8F302B` (`--palette-ember`) | Furigana (`<rt>`), judul/arti pada header contoh penerapan, teks _badge_ cara baca (`#EDDCD4`), kalimat catatan pengecualian rumus, dan sorotan istilah penting[cite: 1]. |
| **Inverted Texts**  | `#F7F6F8` (`--dusk-50`) / `#EDDCD4` (`--dusk-200`) / `#C2CCD5` (`--dusk-300`) | Teks Kanji hasil (`#F7F6F8`), label atas (`#EDDCD4`), dan terjemahan bawah (`#C2CCD5`) di dalam kartu `#2A0E16`.              |

---

## 3. Tipografi, Aturan Semantik & Responsivitas

### A. Skala Tipografi & Pemetaan Elemen

- **Aturan Wajib Heading:** Semua elemen `<h2>`, `<h3>`, dan `<h4>` wajib menyertakan `margin: 0` (atau `margin: 0 0 0.5rem 0` bila memerlukan jarak dengan elemen di bawahnya)[cite: 1].
- **Judul Bagian (`<h2>`):** `color: #2A0E16; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0`[cite: 1]
- **Judul Sub-Kartu / Rumus (`<h3>`):** `color: #2A0E16; font-size: 18px; font-weight: 700; line-height: 1.4; margin: 0 0 0.6rem 0` (aksen keterangan di dalam judul menggunakan `<span style="color: #8F302B">`)[cite: 1]
- **Rumus Inti pada Kotak Rumus (`<strong>`):** `display: block; color: #2A0E16; font-size: 18px; font-weight: 700; line-height: 1.4; margin: 0 0 0.6rem 0` (gunakan `margin: 0` bila tidak diikuti catatan di bawahnya)
- **Judul Kotak Sorotan (`<h4>`):** `color: #2A0E16; font-size: 16px; font-weight: 700; line-height: 1.4; margin: 0 0 0.5rem 0`[cite: 1]
- **Kalimat Penjelasan Utama (`<p>`):** `color: #41262D; font-size: 16px; line-height: 1.6; margin: 1rem 0`[cite: 1]
- **Paragraf Section Ringkasan (`<p>`):** `color: #41262D; font-size: 16px; line-height: 1.6; margin-top: 1rem` (istilah romaji inline menggunakan `<span style="font-style: italic">`)
- **Kalimat Catatan / Pengecualian Rumus (`<p>`):** `color: #8F302B; font-size: 14px; line-height: 1.4; margin: 0`[cite: 1]
- **Kata Hiragana / Kanji / Katakana pada Kartu Kosakata (`<p>`, opsional dengan `<ruby>`):** `color: #2A0E16; font-size: 32px; font-weight: 700; line-height: 1.4; margin: 0 0 0.35rem 0` (**Wajib** menggunakan `<p>`, bukan `<div>`)
- **Arti / Judul Header Contoh Penerapan (`<p>`):** `color: #8F302B; font-size: 20px; font-weight: 700; letter-spacing: 0.04em; margin: 0 0 0.5rem 0; line-height: 1.2`
- **Teks Target pada Header Contoh Penerapan (`<p>`):** `color: #2A0E16; font-size: 32px; font-weight: 700; letter-spacing: 0.04em; margin: 0 0 0.5rem 0; line-height: 1.2`
- **Badge Cara Baca Contoh Penerapan (`<span>`):** `display: inline-block; background-color: #EDDCD4; color: #8F302B; font-size: 15px; font-weight: 600; padding: 6px 20px; border-radius: 999px`
- **Kata pada Pecahan Rumus (`<p style="margin:0"><strong>`):** `display: block; color: #2A0E16; font-size: 20px; margin-bottom: 2px` (atau `#F7F6F8` pada kartu hasil akhir `#2A0E16`), diapit oleh label atas dan keterangan bawah menggunakan `<span>` (`font-size: 12px`)
- **Teks Furigana (`<rt>`):** `color: #8F302B; font-size: 16px; font-weight: 600`

### B. Teknik Responsivitas Tanpa Media Query

Karena _inline CSS_ tidak mendukung `@media`, gunakan dua pola Flexbox berikut agar tampilan otomatis beradaptasi di layar mobile:

1. **Grid Kartu Maksimal 2 Kolom (Kosakata):**
   - **Kontainer:** `display: flex; flex-wrap: wrap; gap: 1rem`
   - **Item Kartu:** `box-sizing: border-box; flex: 1 1 45%; min-width: 200px`
   - _Cara Kerja:_ Pada layar desktop/tablet, `45%` memastikan maksimal hanya 2 kartu yang muat dalam satu baris. Saat lebar layar menyempit di bawah ~440px (mobile), `min-width: 200px` memaksa kartu turun menjadi 1 kolom penuh secara rapi.

2. **Pecahan Rumus Horizontal-ke-Vertikal (_Fab Four Calc Technique_):**
   - **Kontainer:** `display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap`
   - **Item Kartu Pecahan:** `flex: 1 1 calc((450px - 100%) * 999); min-width: 0; box-sizing: border-box`
   - **Simbol Operator (`+` / `=`):** `text-align: center; color: #4A3038; font-size: 20px; font-weight: 700; line-height: 1.2; padding: 2px 4px`
   - _Cara Kerja:_ Saat lebar kontainer di atas `450px` (desktop), nilai `calc` menjadi negatif sehingga seluruh elemen berjejer horizontal dalam 1 baris. Saat lebar kontainer di bawah `450px` (mobile), nilai `calc` menjadi sangat besar sehingga setiap kartu pecahan melebar penuh (`100%`) dan simbol operator otomatis bertumpuk di barisnya masing-masing secara terpusat.

---

## 4. Blok Komponen Standar (Base Components)

### A. Kontainer Bagian (`<section>`)

Wadah utama untuk setiap sub-bab materi[cite: 1]. Latar belakang `<section>` **wajib** menggunakan warna putih (`background-color: #FFFFFF`). Gunakan `<p>` untuk seluruh kalimat pengantar atau penjelasan teori[cite: 1].

```html
<section
	style="background-color: #FFFFFF; border: 1px solid #2A0E16; border-radius: 12px; padding: 1.75rem; margin-bottom: 24px"
>
	<h2 style="color: #2A0E16; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0">
		Judul Bagian Materi
	</h2>

	<p style="color: #41262D; font-size: 16px; line-height: 1.6; margin: 1rem 0">
		Kalimat penjelasan teori menggunakan elemen paragraf dengan penekanan pada
		<strong style="color: #2A0E16"
			>rumus utama (<span style="color: #8F302B">cara baca</span>)</strong
		>
		serta <strong style="color: #8F302B">poin pengecualian</strong> yang wajib diingat.
	</p>
</section>
```

### B. Kartu Kosakata

Setiap kata Hiragana, Kanji, maupun Katakana di dalam kartu **wajib menggunakan elemen `<p>`** (dengan `margin` eksplisit agar _default margin_ tidak memengaruhi tata letak). Bila menggunakan Kanji berfurigana, tempatkan `<ruby>` dan `<rt>` di dalam `<p>`. Elemen lain seperti angka/arti, _badge_/_pill_, dan romaji tetap menggunakan `<strong>` atau `<span>`.

```html
<div
	style="background-color: #F6EEEA; border: 1px solid #EDDCD4; border-radius: 10px; padding: 1.25rem; box-sizing: border-box; flex: 1 1 45%; min-width: 200px"
>
	<div
		style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem"
	>
		<strong style="color: #2A0E16; font-size: 18px">25.000</strong>
		<span
			style="background-color: #EDDCD4; color: #4A3038; font-size: 14px; font-weight: 600; padding: 4px 10px; border-radius: 999px"
			>2 | 5000</span
		>
	</div>

	<p
		style="color: #2A0E16; font-size: 32px; font-weight: 700; line-height: 1.4; margin: 0 0 0.35rem 0"
	>
		にまんごせん
	</p>

	<span style="display: block; color: #4A3038; font-size: 16px; font-style: italic">
		niman gosen
	</span>
</div>
```

### C. Contoh Penerapan

Komponen ini ditempatkan di dalam `<section>` untuk memvisualisasikan cara menggabungkan unsur kata/pola menjadi bentuk akhir. Kontainer luar menggunakan permukaan hangat `#F6EEEA` berisi blok header contoh (arti, kata/frasa target, dan _pill_ cara baca) serta kotak pecahan rumus `#EDDCD4` dengan sub-kartu `#F6EEEA`, simbol operator (`+`, `=`), dan kartu dengan penekanan khusus `#2A0E16`. Untuk kata yang menggunakan kanji selalu tambahkan furigana.

```html
  <div
		style="background-color: #F6EEEA; padding: 1.5rem 1.5rem; border-radius: 12px; text-align: center"
	>
		<div style="margin-bottom: 1.75rem">
			<p
				style="color: #8F302B; font-size: 20px; font-weight: 700; letter-spacing: 0.04em; margin: 0 0 0.5rem 0; line-height: 1.2"
			>
				Saya membaca buku di perpustakaan.
			</p>
			<p
				style="color: #2A0E16; font-size: 32px; font-weight: 700; letter-spacing: 0.04em; margin: 0 0 0.5rem 0; line-height: 1.2"
			>
				<ruby>私<rt style="color: #8F302B; font-size: 16px; font-weight: 600">わたし</rt></ruby>は <ruby>図書館<rt style="color: #8F302B; font-size: 16px; font-weight: 600">としょかん</rt></ruby> で <ruby>本<rt style="color: #8F302B; font-size: 16px; font-weight: 600">ほん</rt></ruby> を <ruby>読<rt style="color: #8F302B; font-size: 16px; font-weight: 600">よ</rt></ruby>みます。
			</p>
			<span
				style="display: inline-block; background-color: #EDDCD4; color: #8F302B; font-size: 15px; font-weight: 600; padding: 6px 20px; border-radius: 999px"
			>
				watashi wa toshokan de hon o yomimasu
			</span>
		</div>

		<div
			style="background-color: #EDDCD4; border: 1px solid #C2CCD5; border-radius: 12px; padding: 1.125rem 1.25rem; display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap"
		>
			<div
				style="flex: 1 1 calc((450px - 100%) * 999); min-width: 0; box-sizing: border-box; background-color: #F6EEEA; border: 1px solid #EDDCD4; border-radius: 10px; padding: 0.875rem 0.75rem; text-align: center"
			>
				<span style="display: block; color: #4A3038; font-size: 12px; margin-bottom: 4px"
					>Subjek (Saya)</span
				>
				<p style="margin: 0">
					<strong style="display: block; color: #2A0E16; font-size: 20px; margin-bottom: 2px"
						><ruby>私<rt style="color: #8F302B; font-size: 11px; font-weight: 600">わたし</rt></ruby>は</strong
					>
				</p>
				<span style="display: block; color: #4A3038; font-size: 12px">watashi wa</span>
			</div>

			<span
				style="text-align: center; color: #4A3038; font-size: 20px; font-weight: 700; line-height: 1.2; padding: 2px 4px"
				>+</span
			>

			<div
				style="flex: 1 1 calc((450px - 100%) * 999); min-width: 0; box-sizing: border-box; background-color: #F6EEEA; border: 1px solid #EDDCD4; border-radius: 10px; padding: 0.875rem 0.75rem; text-align: center"
			>
				<span style="display: block; color: #4A3038; font-size: 12px; margin-bottom: 4px"
					>Lokasi (Perpustakaan)</span
				>
				<p style="margin: 0">
					<strong style="display: block; color: #2A0E16; font-size: 20px; margin-bottom: 2px"
						><ruby>図書館<rt style="color: #8F302B; font-size: 11px; font-weight: 600">としょかん</rt></ruby></strong
					>
				</p>
				<span style="display: block; color: #4A3038; font-size: 12px">toshokan</span>
			</div>

			<span
				style="text-align: center; color: #4A3038; font-size: 20px; font-weight: 700; line-height: 1.2; padding: 2px 4px"
				>+</span
			>

			<div
				style="flex: 1 1 calc((450px - 100%) * 999); min-width: 0; box-sizing: border-box; background-color: #2A0E16; border: 1px solid #4A3038; border-radius: 10px; padding: 0.875rem 0.75rem; text-align: center"
			>
				<span style="display: block; color: #EDDCD4; font-size: 12px; margin-bottom: 4px"
					>Partikel Lokasi</span
				>
				<p style="margin: 0">
					<strong style="display: block; color: #F7F6F8; font-size: 20px; margin-bottom: 2px"
						>で</strong
					>
				</p>
				<span style="display: block; color: #C2CCD5; font-size: 12px">de (di)</span>
			</div>

			<span
				style="text-align: center; color: #4A3038; font-size: 20px; font-weight: 700; line-height: 1.2; padding: 2px 4px"
				>+</span
			>

			<div
				style="flex: 1 1 calc((450px - 100%) * 999); min-width: 0; box-sizing: border-box; background-color: #F6EEEA; border: 1px solid #EDDCD4; border-radius: 10px; padding: 0.875rem 0.75rem; text-align: center"
			>
				<span style="display: block; color: #4A3038; font-size: 12px; margin-bottom: 4px"
					>Aktivitas (Membaca Buku)</span
				>
				<p style="margin: 0">
					<strong style="display: block; color: #2A0E16; font-size: 20px; margin-bottom: 2px"
						><ruby>本<rt style="color: #8F302B; font-size: 11px; font-weight: 600">ほん</rt></ruby>を<ruby>読<rt style="color: #8F302B; font-size: 11px; font-weight: 600">よ</rt></ruby>みます</strong
					>
				</p>
				<span style="display: block; color: #4A3038; font-size: 12px">hon o yomimasu</span>
			</div>
		</div>
	</div>
```

### D. Kotak Rumus Utama

Komponen ini ditempatkan di dalam `<section>` untuk menyoroti pola kalimat, aturan baca, atau rumus pembentukan kata secara terpusat (_centered_).

- **Kontainer luar (`<div>`):** Menggunakan permukaan `#F6EEEA` dengan garis tepi `1px solid #EDDCD4`, `border-radius: 10px`, `padding: 1.5rem 1.25rem`, `margin-bottom: 1.5rem`, dan `text-align: center`.
- **Judul rumus (`<h3>`):** Menggunakan `color: #2A0E16; font-size: 18px; font-weight: 700; line-height: 1.4; margin: 0 0 0.6rem 0`. Keterangan rentang atau penjelas singkat di dalam judul (seperti `(1–24)`) diberi warna aksen `<span style="color: #8F302B">`.
- **Rumus inti (`<strong>`):** **Wajib** menggunakan `<strong>` dengan `display: block` (`color: #2A0E16; font-size: 18px; font-weight: 700; line-height: 1.4; margin: 0 0 0.6rem 0`), bukan `<p>`. Jika tidak diikuti paragraf catatan di bawahnya, ubah menjadi `margin: 0`.
- **Catatan / pengecualian (`<p>`):** Opsional di bagian bawah; bila disertakan, **wajib** menggunakan elemen `<p>` dengan `color: #8F302B; font-size: 14px; line-height: 1.4; margin: 0`.

```html
<div
	style="background-color: #F6EEEA; border: 1px solid #EDDCD4; border-radius: 10px; padding: 1.5rem 1.25rem; margin-bottom: 1.5rem; text-align: center"
>
	<h3
		style="color: #2A0E16; font-size: 18px; font-weight: 700; line-height: 1.4; margin: 0 0 0.6rem 0"
	>
		Rumus Penyebutan Jam <span style="color: #8F302B">(1–24)</span>
	</h3>

	<strong
		style="display: block; color: #2A0E16; font-size: 18px; font-weight: 700; line-height: 1.4; margin: 0 0 0.6rem 0"
	>
		午前 / 午後 + Angka + 時
	</strong>

	<p style="color: #8F302B; font-size: 14px; line-height: 1.4; margin: 0">
		*Terdapat pengecualian bacaan pada jam 4 (よじ), jam 7 (しちじ), dan jam 9 (くじ)
	</p>
</div>
```

### E. Section Ringkasan

Komponen ini digunakan sebagai bagian penutup sub-bab atau modul untuk merangkum inti materi secara ringkas dalam bentuk paragraf langsung (tanpa daftar berpoin, tabel, maupun sub-kartu tambahan).

- **Kontainer luar (`<section>`):** Mengikuti standar kontainer bagian (`background-color: #FFFFFF; border: 1px solid #2A0E16; border-radius: 12px; padding: 1.75rem; margin-bottom: 24px`).
- **Judul section (`<h2>`):** Menggunakan teks judul `Ringkasan` dengan `color: #2A0E16; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0`.
- **Paragraf ringkasan (`<p>`):** Setiap poin ringkasan ditulis sebagai paragraf `<p>` terpisah dengan `color: #41262D; font-size: 16px; line-height: 1.6; margin-top: 1rem`.
- **Penekanan & istilah inline:**
  - Kata kunci, partikel pembanding, atau arti singkat menggunakan `<strong style="color: #2A0E16">`.
  - Poin aksen atau unsur pengganti yang menjadi fokus utama menggunakan `<strong style="color: #8F302B">`.
  - Istilah romaji di dalam kalimat dibungkus `<span style="font-style: italic">...</span>`.
  - Tanda kutip ganda di dalam teks menggunakan entitas HTML `&#34;`.

```html
<section
	style="background-color: #FFFFFF; border: 1px solid #2A0E16; border-radius: 12px; padding: 1.75rem; margin-bottom: 24px"
>
	<h2 style="color: #2A0E16; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0">
		Ringkasan
	</h2>

	<p style="color: #41262D; font-size: 16px; line-height: 1.6; margin-top: 1rem">
		Partikel <strong style="color: #2A0E16">も</strong> berarti
		<strong style="color: #2A0E16">&#34;juga&#34;</strong> atau
		<strong style="color: #2A0E16">&#34;serta&#34;</strong>.
	</p>

	<p style="color: #41262D; font-size: 16px; line-height: 1.6; margin-top: 1rem">
		Untuk menambahkan makna &#34;juga&#34; pada kalimat, cukup susun kalimat dasar menggunakan
		partikel <strong style="color: #2A0E16">は</strong> lalu gantikan langsung dengan
		<strong style="color: #8F302B">も</strong>—baik pada bentuk sekarang (<span
			style="font-style: italic"
			>desu</span
		>), bentuk lampau (<span style="font-style: italic">deshita</span>), maupun kalimat tanya
		(<span style="font-style: italic">desu ka / deshita ka</span>).
	</p>
</section>
```
