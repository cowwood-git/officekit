import * as zxingModule from '@zxing/library';
import sharp from 'sharp';

// @zxing/library 는 CommonJS 다. Node 22(CI)의 ESM 로더는 이름 붙은 내보내기를 못 찾아
// «does not provide an export named 'BinaryBitmap'» 으로 죽는다(Node 26 맥에서는 통과해 안 보였다).
// 그래서 모듈 전체를 받아 default(= module.exports) 쪽을 먼저 쓴다.
const zxing = ((zxingModule as unknown as { default?: typeof zxingModule }).default ??
  zxingModule) as typeof zxingModule;
const { BinaryBitmap, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } = zxing;

/** 생성한 바코드 PNG를 실제 디코더로 읽어 스캔 가능성을 자동 검증한다. */
export async function decodeBarcodePng(
  buffer: Buffer,
): Promise<{ text: string; format: string | number }> {
  const { data, info } = await sharp(buffer)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const source = new RGBLuminanceSource(new Uint8ClampedArray(data), info.width, info.height);
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));
  const reader = new MultiFormatReader();
  reader.setHints(new Map());
  const result = reader.decodeWithState(bitmap);
  return { text: result.getText(), format: result.getBarcodeFormat() };
}
