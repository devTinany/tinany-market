// o mesmo desenho do icone do site
export default function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      <rect width="64" height="64" rx="14" fill="#1a3c3a" />
      <path fill="#b78d30" d="M14 14h36v11h-4l-2-5h-7v26l5 2v4H22v-4l5-2V20h-7l-2 5h-4z" />
    </svg>
  )
}
