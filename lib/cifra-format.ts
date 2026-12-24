type CifraTokenKind = 'chord' | 'inline-chord' | 'section-label' | 'sep-slash' | 'sep-arrow' | 'annotation'

interface CifraToken {
  kind: CifraTokenKind
  value: string
}

const separators = /(\s+\/\s+|\s*→\s*|\s*\d+x\b|[()\-])/

function chordTokens(text: string, chordKind: 'chord' | 'inline-chord'): CifraToken[] {
  return text.split(separators).filter(Boolean).map((value) => {
    if (/^\s+\/\s+$/.test(value) || value === '-') return { kind: 'sep-slash', value }
    if (/^\s*(?:→|\d+x|[()])\s*$/.test(value)) return { kind: 'sep-arrow', value }
    if (value.trim().split(/\s+/).length > 3) return { kind: 'annotation', value }
    return { kind: chordKind, value }
  })
}

export function tokenizeCifra(lyrics: string): CifraToken[] {
  return lyrics.split('\n').flatMap((line, index): CifraToken[] => {
    const tokens: CifraToken[] = index ? [{ kind: 'annotation', value: '\n' }] : []
    const section = line.match(/^([^:]+:)(.*)$/)
    if (section) tokens.push({ kind: 'section-label', value: section[1] })

    const parts = (section ? section[2] : line).split(/(\[[^\]]+\])/g).filter(Boolean)
    const hasInlineChords = parts.some((part) => /^\[[^\]]+\]$/.test(part))
    for (const part of parts) {
      if (/^\[[^\]]+\]$/.test(part)) {
        tokens.push(...chordTokens(part.slice(1, -1), 'inline-chord'))
      } else if (hasInlineChords && !section) {
        tokens.push({ kind: 'annotation', value: part })
      } else {
        tokens.push(...chordTokens(part, 'chord'))
      }
    }
    return tokens
  })
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }
    return entities[character]
  })
}

export function formatCifraLyricsHtml(lyrics: string): string {
  return tokenizeCifra(lyrics)
    .map(({ kind, value }) => `<span class="${kind}">${escapeHtml(value)}</span>`)
    .join('')
}

export const CIFRA_LYRICS_PRINT_STYLES = `
  .chord, .inline-chord { color: #f97316; font-weight: bold; }
  .inline-chord { background-color: #f0f0f0; border-radius: 4px; }
  .section-label, .sep-slash, .annotation { color: #000; font-weight: normal; }
  .sep-arrow { color: #2563eb; }
  @media print {
    html, body, .cifra-content, .chord, .inline-chord, .section-label, .sep-slash, .sep-arrow, .annotation {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`
