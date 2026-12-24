import { useCallback, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'
import { ALL_NOTES, NOTES, CHORD_TYPES, getSemitonesDifference, transposeLyrics, extractChords, formatChordAndLyricLine } from '../../lib/music-utils'
import { parseCifraFromText, sectionsToLyrics } from '../../lib/cifra-import-utils'
import type { Cifra, DraftCifra, Tag } from './models'
import { useResource } from './use-resource'
import { ActionStatus, Button, Choice, Empty, Field, Heading, Page, useUI, useAction } from './ui'
import { CifraText } from './viewer'
import { useWorkspace } from './workspace'

const difficulties = { 'Sem dificuldade': null, 'Fácil': 'FACIL', 'Médio': 'MEDIO', 'Difícil': 'DIFICIL' } as const
const difficultyChoices = Object.keys(difficulties) as (keyof typeof difficulties)[]
const chordQualities = CHORD_TYPES.map((type) => type || 'Maior')
const builders = ['Nenhum', 'Acorde', 'Linha alinhada', 'Seção'] as const

export function CifraEditor({ cifra }: { cifra?: Cifra }) {
  const { styles } = useUI()
  const { api, onCifraSaved } = useWorkspace()
  const [draft, setDraft] = useState<DraftCifra>({
    title: cifra?.title || '',
    artist: cifra?.artist || '',
    lyrics: cifra?.lyrics || '',
    currentKey: cifra?.currentKey || cifra?.originalKey || 'C',
    originalKey: cifra?.originalKey || cifra?.currentKey || 'C',
    capoPosition: cifra?.capoPosition ?? 0,
    difficulty: cifra?.difficulty ?? null,
    notes: cifra?.notes || '',
    tags: cifra?.tags.map(({ tag }) => tag.name) || [],
  })
  const [preview, setPreview] = useState(false)
  const [builder, setBuilder] = useState<(typeof builders)[number]>('Nenhum')
  const [newTag, setNewTag] = useState('')
  const [capo, setCapo] = useState(String(draft.capoPosition))
  const selection = useRef<{ start: number; end: number } | null>(null)
  const action = useAction()
  const availableTags = useResource(useCallback(async (signal) => (
    await api<{ data: Tag[] }>('/tags', { signal })
  ).data, [api]))

  function change<K extends keyof DraftCifra>(name: K, value: DraftCifra[K]) {
    setDraft((current) => ({ ...current, [name]: value }))
  }

  function appendLine(line: string) {
    selection.current = null
    setDraft((current) => ({
      ...current, lyrics: [current.lyrics, line].filter(Boolean).join('\n'),
    }))
  }

  function insertChord(chord: string) {
    const { start, end } = selection.current ?? { start: draft.lyrics.length, end: draft.lyrics.length }
    const inline = '[' + chord + ']'
    change('lyrics', draft.lyrics.slice(0, start) + inline + draft.lyrics.slice(end))
    selection.current = { start: start + inline.length, end: start + inline.length }
  }

  function changeKey(key: string) {
    setDraft((current) => ({
      ...current, currentKey: key,
      lyrics: transposeLyrics(current.lyrics, getSemitonesDifference(current.currentKey, key)),
    }))
  }

  function toggleTag(name: string) {
    setDraft((current) => ({
      ...current, tags: current.tags.includes(name) ? current.tags.filter((tag) => tag !== name) : [...current.tags, name],
    }))
  }

  async function importCifra() {
    const result = await DocumentPicker.getDocumentAsync({ type: 'text/plain', copyToCacheDirectory: true })
    if (result.canceled) return
    const file = new File(result.assets[0].uri)
    let text: string
    try {
      text = await file.text()
    } finally {
      if (file.exists) file.delete()
    }
    const parsed = parseCifraFromText(text)
    if (!parsed.sections.length) throw new Error('Nenhum acorde foi encontrado no arquivo.')
    selection.current = null
    setDraft((current) => ({
      ...current, title: parsed.title, artist: parsed.artist, lyrics: sectionsToLyrics(parsed.sections),
      originalKey: parsed.originalKey, currentKey: parsed.originalKey,
    }))
  }

  async function saveCifra() {
    const capoPosition = Number(capo)
    if (!Number.isSafeInteger(capoPosition) || capoPosition < 0 || capoPosition > 2147483647) {
      throw new Error('Informe um número inteiro válido para o capo.')
    }
    const chords = extractChords(draft.lyrics)
    const { data } = await api<{ data: Cifra }>(cifra ? '/cifras/' + cifra.id : '/cifras', {
      method: cifra ? 'PUT' : 'POST',
      body: {
        ...draft, title: draft.title.trim(), artist: draft.artist.trim(), capoPosition,
        chords, chordsOriginal: extractChords(transposeLyrics(draft.lyrics, getSemitonesDifference(draft.currentKey, draft.originalKey))),
      },
    })
    onCifraSaved(data)
  }

  const tags = [...new Set([...draft.tags, ...(availableTags.data?.map((tag) => tag.name) ?? [])])]

  return (
    <Page>
      <Heading title={cifra ? 'Editar cifra' : 'Nova cifra'} />
      <View style={styles.flow}>
        <Button label="Editar" variant={preview ? 'secondary' : 'primary'} selected={!preview} onPress={() => setPreview(false)} />
        <Button label="Prévia" variant={preview ? 'primary' : 'secondary'} selected={preview} onPress={() => setPreview(true)} />
        {!preview && !cifra && <Button label="Importar .txt" icon="document-outline" disabled={action.busy} onPress={() => action.run(importCifra)} />}
      </View>
      {preview ? (
        draft.lyrics.trim() ? <View style={styles.panel}><CifraText lyrics={draft.lyrics} /></View>
          : <Empty title="Adicione o conteúdo da cifra" icon="musical-notes-outline" />
      ) : (
        <>
          <Field label="Título" value={draft.title} onChangeText={(text) => change('title', text)} />
          <Field label="Artista" value={draft.artist} onChangeText={(text) => change('artist', text)} />
          <View style={styles.panel}>
            <Choice label="Tom original" value={draft.originalKey} choices={ALL_NOTES} onChange={(value) => change('originalKey', value)} />
            <Choice label="Tom atual" value={draft.currentKey} choices={ALL_NOTES} onChange={changeKey} />
            <Field label="Casa do capo" value={capo} onChangeText={setCapo} keyboardType="number-pad" />
            <Choice label="Dificuldade" choices={difficultyChoices}
              value={difficultyChoices.find((key) => difficulties[key] === draft.difficulty) || 'Sem dificuldade'}
              onChange={(key) => change('difficulty', difficulties[key])} />
          </View>
          <Field label="Letra e acordes" placeholder="Cole ou digite sua cifra" multiline style={{ minHeight: 190 }}
            autoCorrect={false} autoCapitalize="none" value={draft.lyrics}
            onSelectionChange={(event) => { selection.current = event.nativeEvent.selection }}
            onChangeText={(value) => change('lyrics', value)} />
          <Choice label="Ferramenta de edição" value={builder} choices={builders} onChange={setBuilder} />
          {builder === 'Acorde' && <ChordPicker onInsert={insertChord} />}
          {builder === 'Linha alinhada' && <LineBuilder onAdd={appendLine} />}
          {builder === 'Seção' && <SectionBuilder onAdd={appendLine} />}
          <Field label="Observações" multiline value={draft.notes} onChangeText={(text) => change('notes', text)} />
          <View style={styles.panel}>
            <Text style={styles.subtitle}>Etiquetas</Text>
            {!!tags.length && <View style={styles.flow}>{tags.map((name) => (
              <Button key={name} label={name} selected={draft.tags.includes(name)}
                variant={draft.tags.includes(name) ? 'primary' : 'secondary'} onPress={() => toggleTag(name)} />
            ))}</View>}
            <Field label="Nova etiqueta" value={newTag} onChangeText={setNewTag} />
            <Button label="Adicionar etiqueta" icon="pricetag-outline" disabled={!newTag.trim()}
              onPress={() => { if (!draft.tags.includes(newTag.trim())) toggleTag(newTag.trim()); setNewTag('') }} />
          </View>
        </>
      )}
      <Button label="Salvar cifra" icon="save-outline" variant="primary"
        disabled={action.busy || !draft.title.trim() || !draft.artist.trim() || !draft.lyrics.trim()}
        onPress={() => action.run(saveCifra)} />
      <ActionStatus action={action} />
    </Page>
  )
}

function ChordPicker({ onInsert }: { onInsert: (chord: string) => void }) {
  const { styles } = useUI()
  const [root, setRoot] = useState('C')
  const [quality, setQuality] = useState('Maior')
  const [bass, setBass] = useState('Sem baixo')
  const chord = root + (quality === 'Maior' ? '' : quality) + (bass === 'Sem baixo' ? '' : '/' + bass)

  return (
    <View style={styles.panel}>
      <Choice label="Nota" value={root} choices={ALL_NOTES.filter((note) => !note.endsWith('m'))} onChange={setRoot} />
      <Choice label="Tipo de acorde" value={quality} choices={chordQualities} onChange={setQuality} />
      <Choice label="Baixo do acorde" value={bass} choices={['Sem baixo', ...NOTES]} onChange={setBass} />
      <Button label={'Inserir ' + chord} icon="add" onPress={() => onInsert(chord)} />
    </View>
  )
}

function LineBuilder({ onAdd }: { onAdd: (line: string) => void }) {
  const { styles } = useUI()
  const [chords, setChords] = useState('')
  const [lyrics, setLyrics] = useState('')
  return (
    <View style={styles.panel}>
      <Field label="Linha de acordes" autoCapitalize="none" autoCorrect={false} value={chords} onChangeText={setChords} />
      <Field label="Linha da letra" value={lyrics} onChangeText={setLyrics} />
      <Button label="Adicionar linha" icon="add" disabled={!chords.trim() && !lyrics.trim()}
        onPress={() => { onAdd(formatChordAndLyricLine(chords, lyrics)); setChords(''); setLyrics('') }} />
    </View>
  )
}

function SectionBuilder({ onAdd }: { onAdd: (line: string) => void }) {
  const { styles } = useUI()
  const [name, setName] = useState('')
  const [chords, setChords] = useState('')
  const [repeat, setRepeat] = useState('1')
  return (
    <View style={styles.panel}>
      <Field label="Nome da seção" value={name} onChangeText={setName} />
      <Field label="Acordes da seção" autoCapitalize="none" autoCorrect={false} value={chords} onChangeText={setChords} />
      <View style={styles.flow}>
        <Button label="/" onPress={() => setChords((value) => value + ' / ')} />
        <Button label="→" onPress={() => setChords((value) => value + ' → ')} />
        <Button label="(" onPress={() => setChords((value) => value + '(')} />
        <Button label=")" onPress={() => setChords((value) => value + ')')} />
        <Button label="-" onPress={() => setChords((value) => value + ' - ')} />
      </View>
      <Field label="Repetições" value={repeat} onChangeText={setRepeat} keyboardType="number-pad" />
      <Button label="Adicionar seção" icon="add" disabled={!name.trim() || !chords.trim() || !/^\d+$/.test(repeat) || Number(repeat) < 1}
        onPress={() => {
          onAdd(name.trim().replace(/:+$/, '') + ': ' + chords.trim() + (Number(repeat) > 1 ? ' ' + repeat + 'x' : ''))
          setName(''); setChords(''); setRepeat('1')
        }} />
    </View>
  )
}
