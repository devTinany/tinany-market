'use client'

import { useEffect, useRef, useState } from 'react'
import { ScanBarcode } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Modal from '@/components/ui/Modal'
import { t } from '@/lib/idioma'

// ainda nao vem nos tipos do typescript
interface Detetor { detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]> }
type ComDetetor = typeof window & { BarcodeDetector?: new (opcoes: { formats: string[] }) => Detetor }

const formatos = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']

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
      const Detetor = (window as ComDetetor).BarcodeDetector
      const ecra = video.current
      if (!Detetor || !ecra) return
      try {
        imagem = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        // fechou antes de a camara abrir
        if (!ativo) return parar()
        ecra.srcObject = imagem
        await ecra.play()
        const detetor = new Detetor({ formats: formatos })
        const procurar = async () => {
          const [lido] = await detetor.detect(ecra).catch(() => [])
          if (!ativo) return
          if (lido) entregar(lido.rawValue)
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

// so aparece nos telemoveis que sabem ler codigos com a camara
export default function LerCamera({ aoLer }: { aoLer: (codigo: string) => void }) {
  const [aberta, setAberta] = useState(false)
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) return null

  return (
    <>
      <button type="button" onClick={() => setAberta(true)} aria-label={t('Ler código com a câmara')} className="flex items-center justify-center w-12 h-12 text-gray-900 bg-white border shrink-0 rounded-xl border-linha md:hidden"><ScanBarcode size={20} /></button>
      <Modal aberto={aberta} titulo={t('Ler código')} onFechar={() => setAberta(false)}>
        <Leitor aoLer={(codigo) => { setAberta(false); aoLer(codigo) }} />
      </Modal>
    </>
  )
}
