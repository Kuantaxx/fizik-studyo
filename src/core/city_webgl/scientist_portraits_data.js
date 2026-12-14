/**
 * Modular barrel for all 50 Science History Museum scientist portraits.
 * Split into 4 packs under ./portraits/ to avoid a single 2.3 MB source file.
 * Sources & licenses documented in assets/scientists/licenses.html.
 */
import { PORTRAITS_PACK_1 } from './portraits/pack_1.js';
import { PORTRAITS_PACK_2 } from './portraits/pack_2.js';
import { PORTRAITS_PACK_3 } from './portraits/pack_3.js';
import { PORTRAITS_PACK_4 } from './portraits/pack_4.js';

export const SCIENTIST_PORTRAIT_PACKS = Object.freeze([
  PORTRAITS_PACK_1,
  PORTRAITS_PACK_2,
  PORTRAITS_PACK_3,
  PORTRAITS_PACK_4,
]);

export const SCIENTIST_PORTRAITS = Object.freeze({
  ...PORTRAITS_PACK_1,
  ...PORTRAITS_PACK_2,
  ...PORTRAITS_PACK_3,
  ...PORTRAITS_PACK_4,
});
