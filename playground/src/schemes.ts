/**
 * The mushaf colour schemes the playground offers, from @quran.ws/tajweed-schemes.
 *
 * Listed by hand so each one is a decision: a scheme appears here once its file
 * validates against the corpus and every class in it has been audited.
 */

import darAlMaarifa from '../../packages/schemes/dar-al-maarifa.json' with { type: 'json' }
import darAlMaarifaTahfeez from '../../packages/schemes/dar-al-maarifa-tahfeez.json' with { type: 'json' }
import indoPak from '../../packages/schemes/indo-pak.json' with { type: 'json' }
import indoPak16Line from '../../packages/schemes/indo-pak-16-line.json' with { type: 'json' }
import qurancom from '../../packages/schemes/qurancom.json' with { type: 'json' }
import type { Scheme } from '@quran.ws/tajweed'

export const SCHEMES: readonly Scheme[] = [
  darAlMaarifa as unknown as Scheme,
  darAlMaarifaTahfeez as unknown as Scheme,
  indoPak as unknown as Scheme,
  indoPak16Line as unknown as Scheme,
  qurancom as unknown as Scheme,
]
