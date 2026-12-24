# Athena: kaynaklı konu kütüphanesi

[![Deploy](https://github.com/latifkedi/athena/actions/workflows/deploy.yml/badge.svg)](https://github.com/latifkedi/athena/actions/workflows/deploy.yml)
[![Kod: MIT](https://img.shields.io/badge/kod-MIT-blue.svg)](LICENSE)
[![İçerik: CC BY-SA 4.0](https://img.shields.io/badge/i%C3%A7erik-CC%20BY--SA%204.0-lightgrey.svg)](content/LICENSE.md)

Türkçe | [English](README.md)

**Canlı site: <https://latifkedi.github.io/athena/>**

Athena, ilk taş aletlerden son keşiflere kadar insanlığın bilgisini 24 alanda yaklaşık 250 konuluk bir kütüphane olarak
sunan iki dilli (Türkçe/İngilizce) statik bir sitedir. Alanlar fizik, tıp ve bilişimden hukuka, sanata ve parapsikolojiye,
oradan felsefe, kelam, tasavvuf, dinler ve mitolojiye uzanır. Bir konuyu ya da kişiyi arayabilir, rafları
gezebilirsiniz.

![Athena ana sayfası: arama kutusu ve 24 alanın durduğu dört raf](docs/ana-sayfa.png)

## İlkeler

- **Karar vermeyiz.** Athena hiçbir iddiaya "doğru", "yanlış" ya da "makul" demez. Her konuda iddialar, türü etiketli
  (deney, gözlem, ispat, kutsal metin, tecrübe vb.) destekleyen ve karşı çıkan kanıtlar, farklı çevrelerin görüşleri ve
  tarihi kesin olmayan konularda tarihlendirme görüşleri yan yana sunulur.
- **Kaynaksız konu yok.** Her iddia bir kaynağa dayanır; kaynağın DOI, arXiv numarası, ISBN'i ya da bağlantısı varsa
  yazılır, mümkünse Wayback Machine arşivi de verilir. `npm run check` kaynak eksikse derlemeyi durdurur, 1970 ve
  sonrasındaki kimliksiz eserler için uyarır.
- **Türkçe ve İngilizce eşittir.** Her konu, başlık ve arayüz metni iki dilde bulunur.

## Özellikler

- Yazım farklarını hoş gören anlık ad araması (Gazali, Gazzâlî, GAZZALİ) ve tam metin arama (Pagefind)
- İlgili konuları metnin yanında gösteren konu sayfaları
- Belgelenmiş tarihlerin zaman çizelgesi ve birkaç konuyu sırayla okutan yolculuklar (`content/journeys.yaml`)
- Açık sorularda görüşlerin yan yana karşılaştırılması
- Fikirler arasında türü belli bağlar: üzerine kurulur, etkilendi, eleştirir, yerini aldı
- Kişi sayfaları, atıf kutusu ve RSS
- Açık ve koyu tema; her sayfa JavaScript olmadan da okunur
- Ölçülebilir sınırların ve açık soruların yer aldığı pano
- Aylık otomatik işler: yeni makaleler (OpenAlex, ön baskı sunucuları), kaynak arşivleme, kırık bağlantı denetimi ve
  mevcut konularla ilgili görünen makalelerin inceleme listesi; ayrıca DOI ve arXiv bilgilerinin aylık doğrulaması

## Teknoloji

[Astro](https://astro.build), [Pagefind](https://pagefind.app), Satori ve Resvg (paylaşım
görselleri), YAML içerik, GitHub Actions ve GitHub Pages.

## Hızlı başlangıç

Gereksinimler: Node.js 22 (CI'da kullanılan sürüm) ve npm.

```bash
npm ci
npm run dev       # yerel geliştirme sunucusu
npm run check     # içerik denetimi: şema, kaynaklar, söz seçimi
npm test          # betiklerin birim testleri
npm run build     # denetim + statik site (dist/) + arama dizini
npm run test:site # dist/ bağlantıları ve sayfa başlıkları, ardından tarayıcı testi (bir kez: npx playwright install chromium)
npm run preview   # derlenmiş siteyi sun
```

Diğer betikler: `npm run feed` (yeni makaleleri çek), `npm run archive` (kaynak bağlantılarını Wayback Machine'e
arşivle), `npm run links` (kaynak bağlantılarını denetle), `npm run review` (yeni makaleleri mevcut konularla eşleştir,
`review.md` yazar) ve `npm run verify` (DOI ve arXiv numaralarını doğrula, `verify-report.md` yazar).

## İçerik yapısı

```
content/nodes/<alan>/     her konu için bir YAML dosyası
content/shelves.yaml      dört raf ve alanların raflardaki sırası
content/journeys.yaml     rehberli yolculuklar
content/dashboard.yaml    ölçülebilir sınırlar ve açık sorular
content/shared-sources.yaml  birden çok konuda kullanılan kaynaklar (@anahtar ile anılır)
content/feed/, archive.json, linkcheck.json  aylık otomatik üretilen veriler
src/                      Astro sayfaları, bileşenler, arama ve stiller
scripts/                  içerik denetimi, makale akışı, arşivleme, doğrulama
```

Bir konu (dosya adı `id` ile aynıdır); `content/nodes/astronomi/kepler.yaml` dosyasından kısaltılmıştır:

```yaml
id: kepler
parent: astronomi
type: text            # field | idea | event | tradition | practice | question | technology | text
date: { year: 1609 }  # yalnızca belgelenmiş olaylar için; tarih tartışmalıysa `datings` kullanın
people: [Johannes Kepler, Tycho Brahe]
title:
  tr: Kepler yasaları
  en: "Kepler's laws"
summary:   { tr: ..., en: ... }   # herkes için
technical: { tr: ..., en: ... }   # uzmanlar için
claims:
  - tr: Gezegenler, bir odağında Güneş bulunan elips yörüngelerde döner.
    en: Planets move in elliptical orbits with the Sun at one focus.
    src: [kepler1609]
evidence:
  - { kind: observation, stance: for, tr: ..., en: ..., src: [kepler1609] }
sources:
  kepler1609:
    type: book
    authors: Kepler, J.
    title: Astronomia Nova
    year: 1609
related: [newton-principia, astroloji]
links:
  - { to: kopernik, rel: builds-on }
```

İki isteğe bağlı alan aylık işlere yardım eder: konudaki `keywords: [...]`, yeni makaleleri o konuyla eşleştirecek ek
sözcükleri listeler; kaynaktaki `doi_year: 2011`, DOI bir yeniden basıma gidiyorsa kayıtlı yılı verir (`year` özgün yıl
olarak kalır, durum `note` alanında belirtilir).

## İsteğe bağlı ayarlar

Hiçbiri zorunlu değildir. GitHub'da Settings, Secrets and variables, Actions altından eklenir.

| Ad | Tür | Ne işe yarar |
|---|---|---|
| `IA_ACCESS_KEY`, `IA_SECRET_KEY` | Secret | Ücretsiz bir archive.org hesabının anahtarları; kimlikli Save Page Now ile arşivleme çok daha hızlı ilerler. |
| `OPENALEX_API_KEY` | Secret | OpenAlex ileride anahtar isterse. |
| `GOATCOUNTER` | Variable | Çerezsiz bir [GoatCounter](https://www.goatcounter.com) ziyaretçi sayacının site kodu. |

Kendi kopyanızı GitHub Pages'te yayınlamak için Settings, Pages, Source değerini GitHub Actions yapın,
`astro.config.mjs` içindeki `site` ve `base` değerlerini güncelleyin ve Deploy iş akışını çalıştırın.

## Katkı

Düzeltme, eksik kaynak, karşıt görüş ve yeni konu katkılarına açığız. Rehber ve inceleme kontrol listesi için
[CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın.

## Atıf

Atıf bilgileri [CITATION.cff](CITATION.cff) dosyasındadır; GitHub'daki "Cite this repository" düğmesi bunu okur.

## Lisans

Kod [MIT Lisansı](LICENSE) ile, `content/` altındaki içerik [CC BY-SA 4.0](content/LICENSE.md) ile yayımlanmıştır.
