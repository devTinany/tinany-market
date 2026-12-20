export default function Alerta({ children }: { children: React.ReactNode }) {
  if (!children) return null
  return <p role="alert" className="bg-red-100 text-red-700 text-sm rounded-lg px-4 py-3">{children}</p>
}
