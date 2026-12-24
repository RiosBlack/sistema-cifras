import { useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { useKeepAwake } from 'expo-keep-awake'
import * as Print from 'expo-print'
import { ALL_NOTES, getSemitonesDifference, transposeChord, transposeLyrics } from '../../lib/music-utils'
import { CIFRA_LYRICS_PRINT_STYLES, escapeHtml, formatCifraLyricsHtml, tokenizeCifra } from '../../lib/cifra-format'
import { getCifra } from './api'
import { ActionStatus, Button, Chip, Choice, Heading, Page, useUI, useAction } from './ui'
import { useWorkspace, type SongView } from './workspace'

export function CifraText({ lyrics, size = 16 }: { lyrics: string; size?: number }) {
  const { color } = useUI()
  const tokenColors = {
    chord: color.orange,
    'inline-chord': color.orange,
    'section-label': color.ink,
    'sep-slash': color.ink,
    'sep-arrow': color.blue,
    annotation: color.ink,
  }
  return (
    <Text selectable style={[reader.mono, { color: color.ink, fontSize: size, lineHeight: size * 1.6 }]}>
      {tokenizeCifra(lyrics).map(({ value, kind }, index) => (
        <Text key={index} style={[
          { color: tokenColors[kind], fontWeight: kind === 'annotation' || kind === 'section-label' ? '400' : '700' },
          kind === 'inline-chord' && { backgroundColor: color.orangeTint },
        ]}>{value}</Text>
      ))}
    </Text>
  )
}

function songAtKey({ cifra, selectedKey }: SongView) {
  const base = cifra.currentKey || cifra.originalKey
  const key = selectedKey || base
  const lyrics = base && key ? transposeLyrics(cifra.lyrics, getSemitonesDifference(base, key)) : cifra.lyrics
  return { lyrics, key }
}

export async function printSongs(songs: SongView[], title: string) {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
    <style>
      body { font-family: sans-serif; margin: 24px; }
      article + article { break-before: page; }
      h1, h2, p { margin: 0 0 10px; }
      .cifra-content { white-space: pre-wrap; overflow-wrap: anywhere; font: 700 14px/1.6 monospace; }
      ${CIFRA_LYRICS_PRINT_STYLES}
    </style></head><body><h1>${escapeHtml(title)}</h1>
    ${songs.map((song) => {
      const { lyrics, key } = songAtKey(song)
      const { cifra } = song
      return `<article><h2>${escapeHtml(cifra.title)}</h2>
        <p>${escapeHtml(cifra.artist)}${key ? ' · Tom ' + escapeHtml(key) : ''}
        ${cifra.capoPosition ? ' · Capo ' + cifra.capoPosition : ''}</p>
        <div class="cifra-content">${formatCifraLyricsHtml(lyrics)}</div>
        ${cifra.notes ? '<p>' + escapeHtml(cifra.notes) + '</p>' : ''}</article>`
    }).join('')}</body></html>`
  await Print.printAsync({ html })
}

export function Viewer({ songs, index = 0, offline = false }: { songs: SongView[]; index?: number; offline?: boolean }) {
  useKeepAwake()
  const [position, setPosition] = useState(index)
  const [size, setSize] = useState(16)
  const song = songs[position]
  if (!song) return null

  return <SongPage key={position} song={song} size={size} setSize={setSize} offline={offline}
    position={position} count={songs.length} goTo={setPosition} />
}

function SongPage({ song, size, setSize, offline, position, count, goTo }: {
  song: SongView
  size: number
  setSize: (size: number) => void
  offline: boolean
  position: number
  count: number
  goTo: (position: number) => void
}) {
  const { color, styles } = useUI()
  const { api, save, user, open, downloads } = useWorkspace()
  const { cifra } = song
  const initialKey = songAtKey(song).key || ''
  const [key, setKey] = useState(initialKey)
  const { lyrics } = songAtKey({ cifra, selectedKey: key })
  const action = useAction()
  const downloaded = downloads.some((item) => item.kind === 'cifra' && item.data.id === cifra.id)

  return (
    <Page>
      <Heading title={cifra.title} subtitle={cifra.artist} />
      <View style={styles.flow}>
        {!!initialKey && <Chip label={song.selectedKey ? 'Tom do repertório ' + initialKey : 'Tom ' + initialKey} accent />}
        {cifra.capoPosition > 0 && <Chip label={'Capo ' + cifra.capoPosition + 'ª casa'} />}
        {offline && <Chip label="Offline" icon="checkmark-circle-outline" accent />}
      </View>
      {count > 1 && (
        <View style={styles.heading}>
          <Button compact label="Cifra anterior" icon="chevron-back" disabled={position === 0} onPress={() => goTo(position - 1)} />
          <Text style={styles.muted}>{position + 1} de {count}</Text>
          <Button compact label="Próxima cifra" icon="chevron-forward" disabled={position === count - 1} onPress={() => goTo(position + 1)} />
        </View>
      )}
      <View style={styles.panel}>
        <View style={styles.heading}>
          <Text style={styles.label}>Leitura</Text>
          <View style={styles.flow}>
            <Button label="A−" accessibilityLabel="Diminuir letra" size="small" disabled={size <= 12} onPress={() => setSize(size - 2)} />
            <Button label="A+" accessibilityLabel="Aumentar letra" size="small" disabled={size >= 28} onPress={() => setSize(size + 2)} />
          </View>
        </View>
        {!!initialKey && <Choice label="Transpor para" value={key} choices={ALL_NOTES} onChange={setKey} />}
        <View style={styles.flow}>
          <Button label="Descer 1 semitom" compact icon="remove" disabled={!initialKey}
            onPress={() => setKey(transposeChord(key, -1))} />
          <Button label="Subir 1 semitom" compact icon="add" disabled={!initialKey}
            onPress={() => setKey(transposeChord(key, 1))} />
          <Button label="Tom inicial" disabled={!initialKey || key === initialKey} onPress={() => setKey(initialKey)} />
        </View>
      </View>
      <View style={[styles.panel, { borderLeftWidth: 3, borderLeftColor: color.primary }]}><CifraText lyrics={lyrics} size={size} /></View>
      {!!cifra.notes && <View style={styles.panel}><Text style={styles.label}>Observações</Text><Text style={styles.muted}>{cifra.notes}</Text></View>}
      <View style={styles.flow}>
        {!offline && (
          <Button label={downloaded ? 'Atualizar download' : 'Baixar cifra'} icon="download-outline" variant="primary"
            disabled={action.busy} onPress={() => action.run(async () => {
              const data = await getCifra(api, cifra.id)
              await save({ kind: 'cifra', data, savedAt: new Date().toISOString() })
            }, 'Cifra disponível em Downloads.')} />
        )}
        <Button label="Imprimir" icon="print-outline" disabled={action.busy}
          onPress={() => action.run(() => printSongs([{ cifra, selectedKey: key }], 'Cifra'))} />
        {!offline && cifra.userId === user.id && (
          <Button label="Editar" icon="create-outline" onPress={() => open({ name: 'cifra-editor', cifra })} />
        )}
      </View>
      <ActionStatus action={action} />
    </Page>
  )
}

const reader = StyleSheet.create({
  mono: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }) },
})
