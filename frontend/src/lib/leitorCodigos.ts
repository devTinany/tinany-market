import { BarcodeFormat, BinaryBitmap, DecodeHintType, HTMLCanvasElementLuminanceSource, HybridBinarizer, MultiFormatOneDReader } from '@zxing/library'

const ajudas = new Map<DecodeHintType, unknown>([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39]],
  [DecodeHintType.TRY_HARDER, true],
])
const leitor = new MultiFormatOneDReader(ajudas)
const tela = document.createElement('canvas')
const LARGURA = 1000

// procura um codigo de barras na imagem que a camara mostra agora
export function lerImagem(video: HTMLVideoElement) {
  if (!video.videoWidth) return undefined
  const escala = Math.min(1, LARGURA / video.videoWidth)
  tela.width = Math.round(video.videoWidth * escala)
  tela.height = Math.round(video.videoHeight * escala)
  tela.getContext('2d', { willReadFrequently: true })?.drawImage(video, 0, 0, tela.width, tela.height)
  try {
    return leitor.decode(new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(tela))), ajudas).getText()
  } catch {
    // sem codigo nesta imagem
    return undefined
  }
}
