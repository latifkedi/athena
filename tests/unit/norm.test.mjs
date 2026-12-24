import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, initial, wordList, turkishTerm, hasWords } from '../../src/lib/norm.ts';

test('fold ignores case, accents and the dotless ı in both languages', () => {
  for (const s of ['Hârezmî', 'HAREZMİ', 'harezmi']) assert.equal(fold(s, 'tr'), 'harezmi');
  assert.equal(fold('Gazzâlî / al-Ghazālī', 'tr'), 'gazzali / al-ghazali');
  assert.equal(fold('İbn Sînâ', 'tr'), 'ibn sina');
  assert.equal(fold('İbn Sînâ', 'en'), 'ibn sina');
  assert.equal(fold('IŞIK', 'tr'), fold('ışık', 'tr'));
  assert.equal(fold('ʿIlm', 'en'), 'ilm');
});

const words = wordList(
  "Işık hızı, ışık, ısı ve kararlılık; kadınların katkısı, ilk adım, kısa bir atıf, avcı, insanlık. LIGO dedektörü, Einstein'ın " +
    'Gazzâlî, yapay zekâ (AI) sorusu, Artemis I, in vitro, ılıman iklim, Irak, ağır İslam İmâm-ı',
);
const term = (s) => turkishTerm(s, words);

test('wordList keeps ı and i apart and leaves out accents and endings', () => {
  for (const w of ['ısı', 'isık', 'kararlılık', 'ligo', 'agır', 'islam', 'i', 'irak']) assert.ok(words.includes(w), w);
  for (const w of ['ın', 'ı', 'ligo dedektörü', 've']) assert.ok(!words.includes(w), w);
});

test('a capital I is read the way the words of the site have it', () => {
  for (const [q, want] of Object.entries({
    IŞIK: 'ışık',
    ISI: 'ısı',
    KARARLILIK: 'kararlılık',
    INSANLIK: 'insanlık',
    AĞIR: 'ağır',
    LIGO: 'ligo',
    'EINSTEIN AI': 'einstein ai',
    'ARTEMIS I': 'artemis i',
    IN: 'in',
    ISLAM: 'islam',
    IRAK: 'irak',
    'İBN SİNA': 'ibn sina',
    EVRİM: 'evrim',
    kuantum: 'kuantum',
  }))
    assert.equal(term(q), want);
});

test('a word typed with other letters than on the site is found too', () => {
  for (const [q, want] of Object.entries({
    isik: 'ısık',
    Isik: 'ısık',
    'ışik': 'ısık',
    gazali: 'gazzali',
    GAZALİ: 'gazzali',
    kararlilik: 'kararlılık',
    'isik hizi': 'ısık hızı',
    ilk: 'ilk', // a word of the site stays as it is
    'in vitro': 'in vitro',
    bilinmeyen: 'bilinmeyen', // neither spelling is there
  }))
    assert.equal(term(q), want);
});

test('words the site does not have follow the word they share the longest beginning with', () => {
  assert.equal(term('ADIMLAR'), 'adımlar');
  assert.equal(term('ATIFLAR'), 'atıflar');
  assert.equal(term('AVCILAR'), 'avcılar');
  assert.equal(term('KISACA'), 'kısaca');
  assert.equal(term('ISIL'), 'ısıl');
  assert.equal(term('KADINLAR'), 'kadınlar');
  assert.equal(term('ILIM'), 'ılım'); // the Turkish reading; "ilim" is written İLİM
  assert.equal(term('İLİM'), 'ilim');
  assert.equal(term("IŞIK'IN"), "ışık'ın");
  assert.equal(term('IIIIIIIIIIII').length, 12);
  assert.equal(turkishTerm('IŞIK LIGO', []), 'ışık lıgo'); // the list has not arrived
});

test('letters without a decomposition and a decomposed İ are read as well', () => {
  assert.equal(fold('Łukasiewicz', 'tr'), fold('lukasiewicz', 'tr'));
  assert.equal(fold('Ørsted', 'en'), 'orsted');
  assert.equal(fold('I\u0307bn', 'tr'), 'ibn');
  assert.equal(term('I\u0307LİM'), 'ilim');
  assert.equal(turkishTerm('lukasiewicz', wordList('Jan Łukasiewicz')), 'łukasiewicz');
});

test('a name stands under its Turkish letter', () => {
  const under = { Îsâ: 'İ', 'İbn Sînâ': 'İ', Işık: 'I', Şâfiî: 'Ş', Çelebi: 'Ç', Émile: 'E', Łukasiewicz: 'L', Ørsted: 'O', Âdem: 'A', 'el-Kindî': 'K', ʿÖmer: 'Ö', 'el-ʿÂmilî': 'A' };
  for (const [name, letter] of Object.entries(under)) assert.equal(initial(name, 'tr'), letter, name);
  assert.equal(initial('Ömer', 'en'), 'O');
  assert.equal(initial('ʿUmar', 'en'), 'U');
  assert.equal(initial('ibn', 'en'), 'I');
});

test('a short word is not found inside another word', () => {
  assert.ok(!hasWords('Kişi ve bilişim', 'ışık', 'tr'));
  assert.ok(hasWords('Beyaz ışığın kırılması', 'ışık', 'tr'));
  assert.ok(hasWords("(ışık) el-Gazzâlî'nin", 'ışık gazzali', 'tr'));
});

test('a page counts as found only when the words are there, whatever their endings', () => {
  const text = "Kitap ve ışık üzerine: Hârezmî'nin eseri";
  for (const q of ['kitaplar', 'ışığın', 'harezmi', 'kitap ışık', 'eserleri', '"kitap"']) assert.ok(hasWords(text, q, 'tr'), q);
  for (const q of ['zzzzqqq', 'kitap yokluk', 'kütüphane']) assert.ok(!hasWords(text, q, 'tr'), q);
});
