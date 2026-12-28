'use client'

import { useEffect, useRef, useState } from 'react'
import { ScanBarcode } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Modal from '@/components/ui/Modal'
import { t } from '@/lib/idioma'

// ainda nao vem nos tipos do typescript
interface Detetor { detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]> }
interface ClasseDetetor {
  new (opcoes: { formats: string[] }): Detetor
  getSupportedFormats: () => Promise<string[]>
}

const formatos = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']

// devolve uma funcao que procura um codigo na imagem de agora
async function criarDetetor(): Promise<(video: HTMLVideoElement) => Promise<string | undefined>> {
  const Nativo = (window as typeof window & { BarcodeDetector?: ClasseDetetor }).BarcodeDetector
  const sabe = Nativo ? await Nativo.getSupportedFormats().catch(() => []) : []
  if (Nativo && sabe.includes('ean_13')) {
    const detetor = new Nativo({ formats: formatos.filter((f) => sabe.includes(f)) })
    return async (video) => (await detetor.detect(video).catch(() => []))[0]?.rawValue
  }
  // o iphone nao sabe ler codigos sozinho: carrega um leitor, so quando e preciso
  const { lerImagem } = await import('@/lib/leitorCodigos')
  let anterior: string | undefined
  return async (video) => {
    const lido = lerImagem(video)
    // so conta se sair igual duas vezes, para nao entrar um codigo mal lido
    const certo = lido !== undefined && lido === anterior ? lido : undefined
    if (lido) anterior = lido
    return certo
  }
}

function Leitor({ aoLer }: { aoLer: (codigo: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  // sempre a mesma funcao, para a camara nao reiniciar
  const [entregar] = useState(() => aoLer)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    let imagem: MediaStream | null = null
    let espera: ReturnType<typeof setTimeout>
    const parar = () => imagem?.getTracks().forEach((faixa) => faixa.stop())

    async function ligar() {
      const ecra = video.current
      if (!ecra) return
      try {
        imagem = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
        // fechou antes de a camara abrir
        if (!ativo) return parar()
        ecra.srcObject = imagem
        await ecra.play()
        const detetar = await criarDetetor()
        const procurar = async () => {
          const lido = await detetar(ecra)
          if (!ativo) return
          if (lido) entregar(lido)
          else espera = setTimeout(procurar, 200)
        }
        procurar()
      } catch {
        if (ativo) setErro(t('Não foi possível abrir a câmara. Vê se deste autorização.'))
      }
    }

    ligar()
    return () => {
      ativo = false
      clearTimeout(espera)
      parar()
    }
  }, [entregar])

  return (
    <div className="space-y-3">
      <Alerta>{erro}</Alerta>
      {!erro && <video ref={video} muted playsInline className="object-cover w-full bg-black aspect-square rounded-xl" />}
      <p className="text-sm text-center text-gray-600">{t('Aponta a câmara para o código de barras')}</p>
    </div>
  )
}

// so aparece no telemovel; a camara so existe em https
export default function LerCamera({ aoLer }: { aoLer: (codigo: string) => void }) {
  const [aberta, setAberta] = useState(false)
  if (!navigator.mediaDevices) return null

  return (
    <>
      <button type="button" onClick={() => setAberta(true)} aria-label={t('Ler código com a câmara')} className="flex items-center justify-center w-12 h-12 text-gray-900 bg-white border shrink-0 rounded-xl border-linha md:hidden"><ScanBarcode size={20} /></button>
      <Modal aberto={aberta} titulo={t('Ler código')} onFechar={() => setAberta(false)}>
        <Leitor aoLer={(codigo) => { setAberta(false); aoLer(codigo) }} />
      </Modal>
    </>
  )
}
