// Círculo das quintas para transposição
export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
export const NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]

// Todas as notas disponíveis para seleção (sustenidos e bemóis) - Maiores e Menores
export const ALL_NOTES = [
  // Tons maiores
  "C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B",
  // Tons menores
  "Cm", "C#m", "Dbm", "Dm", "D#m", "Ebm", "Em", "Fm", "F#m", "Gbm", "Gm", "G#m", "Abm", "Am", "A#m", "Bbm", "Bm"
]

// Acordes comuns e suas variações
export const CHORD_TYPES = [
  "",
  "m",
  "7",
  "m7",
  "maj7",
  "sus2",
  "sus4",
  "dim",
  "aug",
  "6",
  "m6",
  "9",
  "m9",
  "add9",
  "11",
  "13",
]

// Extrai a nota base de um acorde (incluindo 'm' para tons menores)
export function extractBaseNote(chord: string): string {
  const match = chord.match(/^([A-G][#b]?m?)/)
  return match ? match[1] : chord
}

// Normaliza nota para usar apenas sustenidos
export function normalizeNote(note: string): string {
  const flatToSharp: { [key: string]: string } = {
    Db: "C#",
    Eb: "D#",
    Gb: "F#",
    Ab: "G#",
    Bb: "A#",
    Dbm: "C#m",
    Ebm: "D#m",
    Gbm: "F#m",
    Abm: "G#m",
    Bbm: "A#m",
  }
  return flatToSharp[note] || note
}

// Limpa acordes inválidos (remove ## ou bb duplos)
function cleanChord(chord: string): string {
  // Remove ## duplos ou mais - substitui por apenas um #
  chord = chord.replace(/#{2,}/g, '#')
  // Remove bb duplos ou mais - substitui por apenas um b
  chord = chord.replace(/b{2,}/g, 'b')
  return chord
}

// Transpõe um acorde por um número de semitons
export function transposeChord(chord: string, semitones: number): string {
  if (!chord || semitones === 0) return chord

  // Limpa o acorde antes de transpor
  chord = cleanChord(chord)

  const slash = chord.match(/^(.+)\/([A-G][#b]?)$/)
  if (slash) {
    return `${transposeChord(slash[1], semitones)}/${transposeChord(slash[2], semitones)}`
  }

  const baseNote = extractBaseNote(chord)
  const isMinor = baseNote.endsWith('m')
  
  // Remove 'm' temporariamente para transposição
  const noteWithoutMinor = baseNote.replace(/m$/, '')
  const normalizedNote = normalizeNote(noteWithoutMinor)
  const currentIndex = NOTES.indexOf(normalizedNote)

  if (currentIndex === -1) return chord

  const newIndex = ((currentIndex + semitones) % 12 + 12) % 12
  let newNote = NOTES[newIndex]
  
  // Adiciona 'm' de volta se era um acorde menor
  if (isMinor) {
    newNote = newNote + 'm'
  }

  return chord.replace(baseNote, newNote)
}

// Calcula a diferença em semitons entre duas notas
export function getSemitonesDifference(fromKey?: string | null, toKey?: string | null): number {
  if (!fromKey || !toKey) return 0

  // Remove 'm' para calcular apenas a diferença entre as notas base
  const fromNoteBase = normalizeNote(fromKey.replace('m', ''))
  const toNoteBase = normalizeNote(toKey.replace('m', ''))
  
  const fromIndex = NOTES.indexOf(fromNoteBase)
  const toIndex = NOTES.indexOf(toNoteBase)

  if (fromIndex === -1 || toIndex === -1) return 0

  return (toIndex - fromIndex + 12) % 12
}

// Aplica capotraste (cada casa = +1 semitom)
export function applyCapo(chord: string, capoPosition: number): string {
  return transposeChord(chord, capoPosition)
}

// Sugere posição de capotraste para tons mais fáceis
export function suggestCapoPosition(originalKey: string): number {
  const easyKeys = ["C", "G", "D", "A", "E"]
  // Remove 'm' para obter apenas a nota base
  const originalKeyBase = normalizeNote(originalKey.replace('m', ''))
  const originalIndex = NOTES.indexOf(originalKeyBase)

  if (originalIndex === -1) return 0

  for (const easyKey of easyKeys) {
    const easyIndex = NOTES.indexOf(easyKey)
    const capoPosition = (originalIndex - easyIndex + 12) % 12

    if (capoPosition <= 7) {
      // Máximo 7ª casa
      return capoPosition
    }
  }

  return 0
}

// Extrai acordes de uma letra cifrada
export function extractChords(lyrics: string): string[] {
  // Regex para acordes no formato [C], [Dm7], etc.
  const bracketRegex = /\[([A-G][#b]?(?:m|maj|dim|aug|sus[24]|add\d+|\d+)*)\]/g
  
  // Regex para acordes em seções (formato: Intro: D9 / A / C#m7)
  const sectionRegex = /\b([A-G][#b]?(?:m|maj|dim|aug|sus[24]|add\d+|\d+)*)\b/g
  
  const bracketMatches = [...(lyrics.match(bracketRegex) || [])].map(match => match.slice(1, -1))
  const sectionMatches = [...(lyrics.match(sectionRegex) || [])]
  
  const allChords = [...bracketMatches, ...sectionMatches]
  return [...new Set(allChords)] // Remove duplicatas
}

// Transpõe todos os acordes em uma letra
export function transposeLyrics(lyrics: string, semitones: number): string {
  if (semitones === 0) return lyrics

  const chord = String.raw`[A-G][#b]?(?:m|maj|M|dim|aug|sus|add|\d+)*(?:\([^)]*\))?(?:\/[A-G][#b]?)?`
  const bracketChord = new RegExp(String.raw`\[(${chord})\]`, 'g')
  const sectionChord = new RegExp(String.raw`(?<![\p{L}\d#])${chord}(?![\p{L}\d#])`, 'gu')

  return lyrics.split('\n').map((line) => {
    const colon = line.indexOf(':')
    if (colon >= 0) {
      const label = line.slice(0, colon + 1)
      const progression = line.slice(colon + 1)
      return label + progression.replace(sectionChord, (match) => transposeChord(match, semitones))
    }
    return line.replace(bracketChord, (_match, match: string) => `[${transposeChord(match, semitones)}]`)
  }).join('\n')
}

export function formatChordAndLyricLine(chordLine: string, lyricLine: string): string {
  if (!chordLine.trim()) return lyricLine
  if (!lyricLine.trim()) return chordLine

  // Converte as linhas em arrays de caracteres para alinhamento
  const chords = chordLine.split("")
  const lyrics = lyricLine.split("")

  let result = ""
  let chordBuffer = ""
  let inChord = false

  // Processa caractere por caractere
  for (let i = 0; i < Math.max(chords.length, lyrics.length); i++) {
    const chord = chords[i] || " "
    const lyric = lyrics[i] || " "

    // Se encontrou um acorde (não é espaço)
    if (chord !== " " && !inChord) {
      // Inicia um novo acorde
      chordBuffer = chord
      inChord = true
    } else if (chord !== " " && inChord) {
      // Continua construindo o acorde
      chordBuffer += chord
    } else if (chord === " " && inChord) {
      // Terminou o acorde, adiciona ao resultado
      result += `[${chordBuffer}]`
      chordBuffer = ""
      inChord = false
    }

    // Adiciona a letra se não estiver em espaço
    if (lyric !== " " || !inChord) {
      result += lyric
    }
  }

  // Se terminou com um acorde pendente
  if (inChord && chordBuffer) {
    result += `[${chordBuffer}]`
  }

  return result
}
