import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { encodeQRMatrix, MAX_QR_BYTES, renderQRCodeSVG } from '../src/core/qr.js';

// Reference matrices from Python qrcode in byte mode, ECC L, mask 0, without a border.
const fixtures = [
  [17, 1, 'ddfc1b592fb69bd851a5f0beff99153aea2ebd7cd90a193824d1ada15cc02be5'],
  [18, 2, '5b39de53ff76b56af352d7cba5582e3c562974dd84c5ba401bec2222ab63ae02'],
  [33, 3, '5794ec75fab4edee9e5d10d7b36568670aa711ecb484752e423efc3997eb78e1'],
  [54, 4, '3919e47678519e6bd66c4d6958de7c872bfb41ae3e73ffec94ba0af03ff9d2da'],
  [79, 5, '3b9c843a580e4e04c16e71100a5682f808828466e90eb562eba498de2796b013'],
  [107, 6, '69eb8f7b041737c2ccacaf458c312488f01dab9ad11c3190eafd2195bdc50648'],
  [135, 7, 'c0971b463ba39c30bcd0a12e46e59649af68c072dfd8ecafceda7e825e9b4d64'],
  [155, 8, 'ab4eeff28c63456f4a157e0d665c6e7667cb13efc600cc04666fa578d95d0cad'],
  [193, 9, '1ad29eb284d5c94a74290b936002e40376132b3fca99393d968f9d06b604711b'],
  [231, 10, '898c440072e3637cdc9a5c17aaabc5c3b4f5ad8fc26a36ccbc4c12b643567794'],
  [271, 10, '97ecf9f48c50f726f0966232ebf05ae92a87ce3cee225de418e95d68922dfc49']
];

for (const [length, version, digest] of fixtures) {
  const text = String.fromCharCode(...Array.from({ length }, (_, index) => 33 + (index * 31) % 93));
  const matrix = encodeQRMatrix(text);
  assert.equal(matrix.length, 17 + version * 4);
  const bits = matrix.map(row => row.join('')).join('');
  assert.equal(createHash('sha256').update(bits).digest('hex'), digest, `matrix for version ${version}`);
}

assert.throws(() => encodeQRMatrix('a'.repeat(MAX_QR_BYTES + 1)), RangeError);
assert.throws(() => encodeQRMatrix('İ'.repeat(136)), RangeError);
assert.match(renderQRCodeSVG('test'), /viewBox="0 0 29 29"/);
console.log('QR versions 1–10, UTF-8 capacity and quiet zone passed.');
