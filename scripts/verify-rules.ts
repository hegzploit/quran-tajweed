/**
 * Checks rules against the mushaf.
 *
 *   pnpm rules:verify
 *
 * A new rule that compiles and matches something looks exactly like a new rule
 * that compiles and matches the wrong thing. So each one is pinned to passages
 * whose ruling is not in dispute — الضالين for المد اللازم الكلمي المثقل, آلآن
 * for المخفف, الحروف المقطعة for الحرفي — and to passages where it must stay
 * silent.
 *
 * Where a rule's total is known in advance, the total is asserted too. المد
 * اللازم الكلمي المخفف occurs in exactly two places in the Quran; a pattern that
 * finds three has found something that is not it.
 *
 * Requires editions/uthmani-hafs.json. Exits non-zero on any failure.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { Tajweed, sliceSpan } from '../packages/core/src/engine.js'
import type { Edition } from '../packages/core/src/edition.js'
import type { Corpus } from '../packages/core/src/types.js'

const here = dirname(fileURLToPath(import.meta.url))
const edition = JSON.parse(
  readFileSync(join(here, '..', 'editions', 'uthmani-hafs.json'), 'utf8'),
) as Edition
const typed = corpus as unknown as Corpus

interface Expectation {
  readonly rule: string
  /** Ayahs the rule must match. */
  readonly matches: readonly string[]
  /** More ayahs the rule must match, kept separate only to be commented on. */
  readonly matchesAlso?: readonly string[]
  /** Ayahs the rule must not match. */
  readonly avoids?: readonly string[]
  /** Exact number of ayahs the rule may match across the whole mushaf. */
  readonly exactlyAyahs?: number
  /** Exact number of occurrences across the whole mushaf. */
  readonly exactlyOccurrences?: number
  readonly why: string
}

const EXPECTATIONS: readonly Expectation[] = [
  {
    rule: 'lam-jalalah-tafkheem.1',
    matches: ['2:7', '2:9', '2:26', '4:58', '39:67'],
    matchesAlso: ['2:109', '27:36'], // يَأۡتِيَ ٱللَّهُ، ءَاتَىٰنِۦَ ٱللَّهُ: the yāʾ is read with a fatḥah
    avoids: ['77:31', '1:1'], // مِنَ ٱللَّهَبِ is not lafẓ al-jalālah; بِسۡمِ ٱللَّهِ is light
    exactlyOccurrences: 1954,
    why: 'لام لفظ الجلالة بعد فتح أو ضم مفخمة: خَتَمَ ٱللَّهُ، إِنَّ ٱللَّهَ، قَالُواْ ٱللَّهُمَّ',
  },
  {
    rule: 'lam-jalalah-tafkheem.2',
    matches: ['2:255', '2:257', '3:2', '24:35', '112:2'],
    avoids: ['1:1', '2:7'],
    exactlyOccurrences: 34,
    why: 'لفظ الجلالة أول الآية: يبدأ به القارئ مفخمًا — ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ',
  },
  {
    rule: 'lam-jalalah-tarqeeq.1',
    matches: ['1:1', '2:8', '3:26', '39:61'],
    avoids: ['2:7', '2:109', '27:36', '77:31'],
    exactlyOccurrences: 565,
    why: 'لام لفظ الجلالة بعد كسر أو تنوين مرققة: بِسۡمِ ٱللَّهِ، قُلِ ٱللَّهُمَّ، وَيُنَجِّي ٱللَّهُ',
  },
  {
    rule: 'lam-jalalah-tarqeeq.2',
    matches: ['1:2', '2:98', '2:115', '2:156'],
    avoids: ['2:7'],
    exactlyOccurrences: 149,
    why: 'لِلَّهِ: لام الجر المكسورة قبل لام لفظ الجلالة — ٱلۡحَمۡدُ لِلَّهِ',
  },
  {
    rule: 'mutaqaribain-idgham-kamil.1',
    matches: ['4:158', '17:24', '17:80', '23:118'],
    avoids: ['83:14', '1:1'], // بَلۡۜ رَانَ: the sakt keeps the lām; ٱلرَّحۡمَٰن is a lām shamsiyyah in one word
    exactlyOccurrences: 12,
    why: 'اللام الساكنة في آخر الكلمة وبعدها راء: قُل رَّبِّ، بَل رَّفَعَهُ ٱللَّهُ',
  },
  {
    rule: 'mutaqaribain-idgham-kamil.2',
    matches: ['77:20'],
    exactlyOccurrences: 1,
    why: 'أَلَمۡ نَخۡلُقكُّم — القاف في الكاف إدغامًا كاملًا، في الموضع الوحيد',
  },
  {
    rule: 'madd-arid-lissukoon.1',
    matches: ['2:165', '2:167', '2:197'],
    avoids: ['2:1', '1:1'],
    exactlyOccurrences: 344,
    why: 'ٱلۡعَذَابِ، ٱلنَّارِ، ٱلۡأَلۡبَٰبِ — ألف مدية قبل آخر حرف في الآية',
  },
  {
    rule: 'madd-arid-lissukoon.2',
    matches: ['2:3', '2:5'],
    avoids: ['1:1'],
    exactlyOccurrences: 1936,
    why: 'يُنفِقُونَ، ٱلۡمُفۡلِحُونَ — واو مدية قبل آخر حرف في الآية، يُسكَّن للوقف',
  },
  {
    rule: 'madd-arid-lissukoon.3',
    matches: ['1:1', '1:2', '1:7'],
    // 112:1 أَحَدٌ has no madd letter before its last letter.
    avoids: ['112:1'],
    exactlyOccurrences: 2255,
    why: 'ٱلرَّحِيمِ، ٱلۡعَٰلَمِينَ، ٱلضَّآلِّينَ — ياء مدية قبل آخر حرف في الآية',
  },
  {
    rule: 'madd-arid-lissukoon.4',
    matches: ['26:94', '26:224', '32:18'],
    exactlyOccurrences: 3,
    why: 'ٱلۡغَاوُۥنَ، يَسۡتَوُۥنَ — الواو المدية مكتوبة واوا صغيرة قبل آخر حرف في الآية',
  },
  {
    rule: 'madd-munfasil.1',
    matches: ['101:3', '2:12', '2:32', '2:7'],
    avoids: ['1:1'],
    exactlyOccurrences: 1705,
    why: 'وَمَآ أَدۡرَىٰكَ، أَلَآ إِنَّهُمۡ — ألف مدية آخر الكلمة والهمزة أول التي بعدها، والهمزة قد تكون تحت الألف، والألف قد تُرسم ياءً عليها ألف خنجرية (2:7)',
  },
  {
    rule: 'madd-munfasil.2',
    matches: ['12:16'],
    exactlyOccurrences: 1,
    why: 'وَجَآءُوٓ أَبَاهُمۡ — واو مدية آخر الكلمة بلا ألف بعدها',
  },
  {
    rule: 'madd-munfasil.3',
    matches: ['2:14'],
    avoids: ['1:1'],
    exactlyOccurrences: 521,
    why: 'قَالُوٓاْ ءَامَنَّا — واو الجماعة المدية وبعدها ألف لا تُقرأ، والهمزة أول الكلمة التالية',
  },
  {
    rule: 'madd-munfasil.4',
    matches: ['2:40'],
    avoids: ['1:1'],
    exactlyOccurrences: 427,
    why: 'يَٰبَنِيٓ إِسۡرَٰٓءِيلَ — ياء مدية آخر الكلمة والهمزة أول التي بعدها',
  },
  {
    rule: 'madd-munfasil.5',
    matches: ['2:21', '2:31', '2:85'],
    avoids: ['69:19', '1:1'],
    exactlyOccurrences: 240,
    why: 'ألف «يا» النداء و«ها» التنبيه موصولة رسمًا بما بعدها — مد منفصل؛ واسم الفعل في 69:19 ألفه أصلية مرسومة فمده متصل',
  },
  {
    rule: 'madd-muttasil.4',
    matches: ['89:23', '39:69'],
    avoids: ['1:1'],
    exactlyOccurrences: 2,
    why: 'ياء مدية بعد حرف مكسور تفصل بينهما ألف زائدة لا تُقرأ، والهمزة في الكلمة نفسها — مد متصل',
  },
  {
    rule: 'madd-silah-kubra.1',
    matches: ['2:112', '2:26'],
    avoids: ['2:17', '1:1'],
    exactlyOccurrences: 321,
    why: 'صلة هاء الضمير بواو أو ياء صغيرة وبعدها همزة أول الكلمة التالية — صلة كبرى، وعليها علامة المد في المصحف',
  },
  {
    rule: 'madd-lazim-kalimi-muthaqqal.1',
    matches: ['1:7', '69:1', '79:34', '80:33', '2:164'],
    avoids: ['1:1', '1:2'],
    why: 'ٱلضَّآلِّينَ، ٱلۡحَآقَّةُ، ٱلطَّآمَّةُ، ٱلصَّآخَّةُ، دَآبَّةٍ — ألف مدية يليها حرف مشدد',
  },
  // The totals below were measured against Quran.com's tajweed markup, letter by
  // letter over the whole mushaf (scripts/audit-scheme-qurancom.ts), not only
  // counted here: every place one source marks and the other does not is
  // accounted for in packages/schemes/sources/qurancom.md.
  {
    rule: 'suqut-hamzat-al-wasl.1',
    matches: ['2:3', '2:4'],
    // 1:7 and 2:2 have hamzat al-wasl only at the start of a word (.2).
    avoids: ['1:7', '2:2', '2:15'],
    exactlyOccurrences: 2711,
    why: 'بِٱلۡغَيۡبِ، وَٱلَّذِينَ — همزة وصل بعد حرف متصل بها في الكلمة، فتسقط في الدرج',
  },
  {
    rule: 'suqut-hamzat-al-wasl.2',
    matches: ['1:7', '2:2'],
    // 2:15 opens with ٱللَّهُ and has no other hamzat al-wasl: at the start of
    // an āyah the reciter begins there, and the hamzah is pronounced. 2:4 has
    // only وَٱلَّذِينَ, inside a word (.1).
    avoids: ['2:15', '1:5', '2:4'],
    // With .1, the 13,252 places the single rule matched before the split.
    exactlyOccurrences: 10541,
    why: 'صِرَٰطَ ٱلَّذِينَ — همزة وصل في أول الكلمة بعد كلمة قبلها، فتسقط في الدرج',
  },
  {
    rule: 'laam-shamsiyyah.4',
    // فَلِلذَّكَرِ مِثۡلُ حَظِّ ٱلۡأُنثَيَيۡنِ — the hamzat al-waṣl is dropped from the
    // writing after lām al-jarr, and the lām of al still merges into the dhāl.
    matches: ['4:176', '2:83'],
    // ٱلۡحَمۡدُ لِلَّهِ: lām al-jarr on lafẓ al-jalālah, not a lām al-taʿrīf before a shamsī letter.
    avoids: ['1:2'],
    exactlyOccurrences: 127,
    why: 'لِلذَّكَرِ، لِلنَّاسِ — لام التعريف بعد لام الجر وقبل حرف شمسي، تُكتب ولا تُلفظ',
  },
  {
    rule: 'laam-shamsiyyah.1',
    matches: ['1:1', '1:7'],
    // قُلۡ هُوَ ٱللَّهُ أَحَدٌ: the lām of lafẓ al-jalālah is not counted here.
    avoids: ['112:1'],
    exactlyOccurrences: 2579,
    why: 'ٱلرَّحۡمَٰنِ، ٱلضَّآلِّينَ — لام التعريف قبل حرف شمسي',
  },
  {
    rule: 'laam-shamsiyyah.2',
    matches: ['2:225', '2:159'],
    avoids: ['112:1', '1:1'],
    exactlyOccurrences: 17,
    why: 'بِٱللَّغۡوِ، ٱللَّٰعِنُونَ — لام التعريف قبل لام مشددة، دون لفظ الجلالة',
  },
  {
    rule: 'laam-shamsiyyah.3',
    matches: ['62:11'],
    exactlyOccurrences: 1,
    why: 'ٱللَّهۡوِ — الموضع الوحيد',
  },
  {
    rule: 'silent-letter.1',
    matches: ['2:5', '2:6', '2:259', '3:144'],
    avoids: ['1:1', '1:7'],
    exactlyOccurrences: 3988,
    why: 'أُوْلَٰٓئِكَ، كَفَرُواْ، مِاْئَةَ، أَفَإِيْن — حرف عليه علامة الزيادة',
  },
  {
    rule: 'silent-letter.2',
    matches: ['2:3', '2:43'],
    // ٱلسَّمَٰوَٰتِ: the wāw carries a fatḥa and is pronounced.
    avoids: ['2:33'],
    exactlyOccurrences: 184,
    why: 'ٱلصَّلَوٰةَ، ٱلزَّكَوٰةَ — واو مرسومة مكان الألف',
  },
  {
    rule: 'madd-lazim-kalimi-mukhaffaf.1',
    matches: ['10:51', '10:91'],
    exactlyAyahs: 2,
    why: 'ءَآلۡـَٰٔنَ، ولا يقع هذا المد في القرآن في غير هذين الموضعين',
  },
  {
    rule: 'madd-lazim-harfi.1',
    matches: ['2:1', '3:1', '19:1', '36:1', '42:2', '50:1', '68:1'],
    // طه: هجاء الطاء والهاء حرفان لا مد فيهما، فلا مد لازم في فاتحتها.
    avoids: ['20:1', '1:1'],
    exactlyOccurrences: 44,
    why: 'فواتح السور التي هجاء حروفها ثلاثة أحرف أوسطها مد',
  },
  {
    rule: 'qalqalah-kubra.1',
    matches: ['112:1', '112:2', '112:3', '112:4', '111:1', '94:7', '96:19'],
    // Neither ends in a qalqalah letter.
    avoids: ['1:1', '1:7'],
    exactlyOccurrences: 381,
    why: 'أَحَدٌ، ٱلصَّمَدُ، يُولَدْ، وَتَبَّ — حرف قلقلة في آخر الآية، والوقف على رؤوس الآي سنة',
  },
  {
    rule: 'qalqalah-sughra.1',
    matches: ['96:1', '2:27'],
    // 20:1 طه and 26:1 طسٓمٓ are letter names — ṭā-hā, ṭā-sīn-mīm — with no
    // sakin ṭāʾ in either. 27:22 أَحَطتُ is إدغام ناقص: the ṭāʾ merges into the
    // tāʾ and is never released, so there is nothing to qalqalah.
    avoids: ['1:1', '20:1', '26:1', '27:22'],
    exactlyOccurrences: 2923,
    why: 'ٱقۡرَأۡ، يَقۡطَعُونَ — حرف قلقلة ساكن في وسط الكلمة غير مدغم',
  },
  {
    rule: 'qalqalah-mutatarrifa.1',
    matches: ['112:3', '2:60', '2:65'],
    // Vowelled at the end of a word: qalqalah only if the reciter stops, which
    // is a choice rather than a property of the text. 1:7 ends صِرَٰطَ … ٱلۡمَغۡضُوبِ
    // and 112:1 ends أَحَدٌ; none of them is qalqalah when continuing.
    // 11:42 ٱرۡكَب مَّعَنَا is إدغام متجانسين and 2:256 قَد تَّبَيَّنَ إدغام: the
    // letter is merged into the next word, not released. 50:1 قٓ and 42:2 عٓسٓقٓ
    // are read qāf, with a long alef and no sakin qāf anywhere in them.
    avoids: ['1:7', '112:1', '111:1', '1:1', '11:42', '2:256', '50:1', '42:2'],
    // Written bare because the ayah ends there, but genuinely sakin — فَٱرۡغَبۡ
    // is an imperative. Guards the fix above against over-correcting.
    matchesAlso: ['94:8', '96:19'],
    exactlyOccurrences: 494,
    why: 'لَمْ يَلِدْ وَلَمْ يُولَدْ — حرف قلقلة ساكن في آخر الكلمة غير مدغم',
  },
  {
    rule: 'madd-lazim-kalimi-muthaqqal.2',
    matches: ['6:80', '39:64'],
    exactlyOccurrences: 2,
    why: 'أَتُحَٰٓجُّوٓنِّي، تَأۡمُرُوٓنِّيٓ — واو مدية يليها حرف مشدد',
  },
  {
    rule: 'madd-lazim-kalimi-muthaqqal.3',
    matches: [],
    // بِأَييِّكُمُ is the only place a yaa precedes a shadda this way, and its
    // yaa follows a fatha and carries no maddah — a written second yaa, not a
    // madd letter. This madd does not occur with yaa in the Quran.
    avoids: ['68:6'],
    exactlyOccurrences: 0,
    why: 'ياء مدية يليها حرف مشدد — لا يقع في القرآن',
  },
  {
    rule: 'idgham-bi-ghunnah-tanween.1',
    // 17:20 opens with fathatan on a doubled letter, before a noon. Normalised,
    // the shadda sits between the tanween and its seat alef.
    matches: ['17:20', '2:22'],
    exactlyOccurrences: 1217,
    why: 'تنوين فتح على حرف مشدد يليه حرف من حروف «يومن» — الشدة لا تمنع الحكم',
  },
  {
    rule: 'raa-tafkheem.6',
    matches: ['2:17', '2:26', '2:61', '2:109'],
    avoids: ['1:1', '112:1'],
    exactlyOccurrences: 608,
    why: 'نَارٗا، كَثِيرٗا — الراء المنونة بالفتح مفخمة وصلا ووقفا',
  },
  {
    rule: 'raa-tafkheem.7',
    matches: ['2:36', '2:54', '2:61', '2:68'],
    // 74:9 ends in a rāʾ with ḍammatān after a yāʾ: light when stopped on, so not this rule.
    avoids: ['1:1', '74:9'],
    exactlyOccurrences: 341,
    why: 'مُسۡتَقَرّٞ وَمَتَٰعٌ، خَيۡرٞ لَّكُمۡ — الراء المنونة بالضم وبعدها كلام في الآية',
  },
  {
    rule: 'raa-tafkheem.8',
    matches: ['11:9', '11:10', '14:34', '22:60'],
    avoids: ['35:7', '74:9'],
    exactlyOccurrences: 16,
    why: 'كَفُورٞ، فَخُورٌ — الراء المنونة بالضم آخر الآية بعد واو أو ألف أو فتح أو ضم، مفخمة وقفا',
  },
  {
    rule: 'tafkheem-rank-1-tahhan.4',
    matches: ['2:10', '2:22', '2:25'],
    avoids: ['1:1', '112:1'],
    exactlyOccurrences: 200,
    why: 'مَرَضٗاۖ، رِزۡقٗا — حرف الاستعلاء المنون بالفتح في مرتبة المفتوح',
  },
  {
    rule: 'tafkheem-rank-2-tahhan.4',
    matches: ['2:10', '2:19', '2:68'],
    avoids: ['1:1', '112:1'],
    exactlyOccurrences: 118,
    why: 'مَّرَضٞ، وَبَرۡقٞ — حرف الاستعلاء المنون بالضم في مرتبة المضموم',
  },
  {
    rule: 'tafkheem-rank-3-relative-tahhan.4',
    matches: ['2:36', '2:76', '2:85'],
    avoids: ['1:1', '112:1'],
    exactlyOccurrences: 188,
    why: 'لِبَعۡضٍ، بَعۡضٖ — حرف الاستعلاء المنون بالكسر في مرتبة المكسور',
  },
  {
    rule: 'raa-tafkheem.4',
    matches: ['2:40', '2:43', '2:286', '29:48'],
    avoids: ['1:1', '112:1'],
    exactlyOccurrences: 51,
    why: 'وَٱرۡكَعُواْ، وَٱرۡحَمۡنَآۚ — الراء الساكنة بعد همزة الوصل مفخمة، لأن الكسر قبلها عارض أو منفصل',
  },
  {
    rule: 'madd-lazim-kalimi-muthaqqal.4',
    matches: ['6:143', '6:144', '10:59', '27:59'],
    avoids: ['1:1', '10:51', '10:91'],
    exactlyOccurrences: 4,
    why: 'همزة الاستفهام على لام التعريف المدغمة: الألف المبدلة من همزة الوصل يمد لها مدًّا لازمًا على وجه الإبدال',
  },
  {
    rule: 'laam-shamsiyyah.5',
    matches: ['6:32', '6:143', '6:144'],
    avoids: ['1:1', '2:2'],
    exactlyOccurrences: 3,
    why: 'لام التعريف بعد لام الابتداء أو بعد الألف المبدلة من همزة الوصل، وبعدها حرف شمسي: تُكتب ولا تُلفظ',
  },
  {
    rule: 'laam-shamsiyyah.6',
    matches: ['77:31'],
    avoids: ['1:1', '6:32'],
    exactlyOccurrences: 1,
    why: 'لام التعريف وبعدها لام مشددة ثم هاء ثم باء: ليست لام لفظ الجلالة، فهي شمسية',
  },
  {
    rule: 'madd-muttasil.1',
    matches: ['2:6', '2:17', '2:19'],
    // 2:21: the vocative yā is munfasil (madd-munfasil.5).
    // 2:72: the alef before the sākin hamzah is its seat, and no madd is read.
    avoids: ['2:21', '2:72'],
    exactlyOccurrences: 1785,
    why: 'ألف مدية بعد حرف مفتوح وبعدها همزة متحركة في الكلمة نفسها — مد متصل؛ وليس منه «يا» النداء ولا «ها» التنبيه',
  },
  {
    rule: 'madd-muttasil.3',
    matches: ['2:81', '4:4'],
    avoids: ['35:43'],
    exactlyOccurrences: 28,
    why: 'ياء مدية بعد حرف مكسور وبعدها همزة في الكلمة نفسها؛ والياء التي هي كرسي الهمزة بعد ياء مشددة ليست حرف مد',
  },
  {
    rule: 'madd-muttasil.5',
    matches: ['2:13', '2:91', '2:154'],
    avoids: ['2:21', '2:31'],
    exactlyOccurrences: 73,
    why: 'ألف بعد ياء أو هاء مفتوحة في وسط الكلمة وبعدها همزة — مد متصل، بخلاف «يا» و«ها» في أول الكلمة',
  },
  {
    rule: 'madd-muttasil.6',
    matches: ['69:19'],
    avoids: ['2:21', '3:66'],
    exactlyOccurrences: 1,
    why: 'اسم الفعل «ها» بمعنى خذوا، والهمزة من بنيته — مد متصل',
  },
  {
    rule: 'madd-muttasil.7',
    matches: ['10:15', '16:90', '20:130', '30:8', '30:16', '42:51'],
    avoids: ['1:1'],
    exactlyOccurrences: 6,
    why: 'ألف مدية وبعدها همزة مكسورة مرسومة تحت الياء في الكلمة نفسها — مد متصل',
  },
  {
    rule: 'madd-munfasil.6',
    matches: ['2:278', '3:130'],
    avoids: ['2:275'],
    exactlyOccurrences: 2,
    why: 'الألف المرسومة واوًا وبعدها ألف لا تُقرأ، والهمزة أول الكلمة التالية — مد منفصل',
  },
  {
    rule: 'madd-munfasil.7',
    matches: ['2:26'],
    avoids: ['33:53'],
    exactlyOccurrences: 1,
    why: 'ياء مدية محذوفة رسمًا مكتوبة ياءً صغيرة آخر الكلمة، والهمزة أول التالية — مد منفصل حكمًا',
  },
  {
    rule: 'madd-munfasil.8',
    matches: ['4:135', '18:16'],
    avoids: ['1:1'],
    exactlyOccurrences: 2,
    why: 'واو مدية محذوفة رسمًا مكتوبة واوًا صغيرة، وبعدها ألف لا تُقرأ، والهمزة أول الكلمة التالية — مد منفصل حكمًا',
  },
  {
    rule: 'qalqalah-kubra.2',
    matches: ['2:200', '3:181', '13:20'],
    // 42:2 ends in the letter name qāf, whose last letter is a sākin fāʾ.
    avoids: ['42:2', '1:1'],
    exactlyOccurrences: 40,
    why: 'القاف المتحركة في آخر الآية تسكن للوقف فتُقلقل؛ وليس منها قاف فاتحة الشورى، فهي اسم حرف آخره فاء',
  },
  {
    rule: 'lam-jalalah-tafkheem.3',
    matches: ['10:59', '27:59'],
    avoids: ['1:1', '6:143'],
    exactlyOccurrences: 2,
    why: 'لام لفظ الجلالة بعد الألف المبدلة من همزة الوصل بعد همزة الاستفهام مفخمة، لأن قبلها فتحًا',
  },
]

let failures = 0

function fail(message: string): void {
  console.error(`  ✗ ${message}`)
  failures += 1
}

/**
 * One engine for all the rules under test, rather than one per rule: `analyze`
 * normalises each ayah once and then runs every rule over it, so building six
 * engines would normalise the whole mushaf six times.
 */
const engine = new Tajweed(typed, { only: EXPECTATIONS.map((expectation) => expectation.rule) })

interface Observed {
  ayahs: string[]
  occurrences: number
  samples: string[]
}

const observed = new Map<string, Observed>(
  EXPECTATIONS.map((expectation) => [expectation.rule, { ayahs: [], occurrences: 0, samples: [] }]),
)

for (const [reference, ayahText] of Object.entries(edition.ayahs)) {
  const byRule = new Map<string, number>()
  for (const span of engine.analyze(ayahText)) {
    const seen = observed.get(span.ruleId)
    if (!seen) {
      continue
    }
    if (!byRule.has(span.ruleId)) {
      byRule.set(span.ruleId, 1)
      seen.ayahs.push(reference)
      if (seen.samples.length < 5) {
        seen.samples.push(`${reference} “${sliceSpan(ayahText, span)}”`)
      }
    }
    seen.occurrences += 1
  }
}

for (const expectation of EXPECTATIONS) {
  if (!engine.rules.some((rule) => rule.id === expectation.rule)) {
    fail(`${expectation.rule}: not found in the corpus`)
    continue
  }

  const { ayahs: matchedAyahs, occurrences, samples } = observed.get(expectation.rule)!
  const matched = new Set(matchedAyahs)
  console.log(`\n${expectation.rule}`)
  console.log(`  ${expectation.why}`)
  console.log(`  ${occurrences} occurrences in ${matchedAyahs.length} ayahs`)
  for (const sample of samples) {
    console.log(`    ${sample}`)
  }

  for (const reference of [...expectation.matches, ...(expectation.matchesAlso ?? [])]) {
    if (!matched.has(reference)) {
      fail(`${expectation.rule}: expected a match at ${reference}, found none`)
    }
  }
  for (const reference of expectation.avoids ?? []) {
    if (matched.has(reference)) {
      fail(`${expectation.rule}: expected no match at ${reference}, found one`)
    }
  }
  if (expectation.exactlyAyahs !== undefined && matchedAyahs.length !== expectation.exactlyAyahs) {
    fail(
      `${expectation.rule}: expected exactly ${expectation.exactlyAyahs} ayahs, ` +
        `found ${matchedAyahs.length} (${matchedAyahs.slice(0, 12).join(', ')})`,
    )
  }
  if (expectation.exactlyOccurrences !== undefined && occurrences !== expectation.exactlyOccurrences) {
    fail(
      `${expectation.rule}: expected exactly ${expectation.exactlyOccurrences} occurrences, ` +
        `found ${occurrences}`,
    )
  }
}

console.log()
if (failures > 0) {
  console.error(`${failures} check(s) failed`)
  process.exit(1)
}
console.log(`all ${EXPECTATIONS.length} pinned rules behave as expected`)
