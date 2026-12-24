import { cn } from "@/lib/utils"
import { tokenizeCifra } from "@/lib/cifra-format"

export { formatCifraLyricsHtml, CIFRA_LYRICS_PRINT_STYLES } from "@/lib/cifra-format"

const tokenClasses = {
  chord: "text-orange-500",
  "inline-chord": "text-orange-500 bg-orange-50 rounded",
  "section-label": "text-black font-normal",
  "sep-slash": "text-black",
  "sep-arrow": "text-blue-600",
  annotation: "text-black font-normal",
}

export function CifraLyricsDisplay({ lyrics, className }: { lyrics: string; className?: string }) {
  return (
    <div className={cn("whitespace-pre-wrap font-mono leading-relaxed font-bold", className)}>
      {tokenizeCifra(lyrics).map(({ kind, value }, index) => (
        <span key={index} className={tokenClasses[kind]}>{value}</span>
      ))}
    </div>
  )
}
