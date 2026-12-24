import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import { ALL_NOTES } from '../../lib/music-utils'
import { getRepertorio } from './api'
import { CollectionBanner } from './collection-banner'
import { CifraList } from './library'
import type { Cifra, CifraSummary, Repertorio, RepertorioItem } from './models'
import { useResource } from './use-resource'
import { printSongs } from './viewer'
import { ActionStatus, Button, CardRow, Chip, Choice, Empty, Field, Heading, Loading, Notice, Page, confirm, useUI, useAction } from './ui'
import { useWorkspace } from './workspace'

const base = '/repertorios/'
const countSongs = (count: number) => count === 1 ? '1 cifra' : count + ' cifras'
const toSongs = (items: RepertorioItem[]) => items.map(({ cifra, selectedKey }) => ({ cifra, selectedKey }))

export function Setlists() {
  const { styles } = useUI()
  const { api, open, downloads } = useWorkspace()
  const [search, setSearch] = useState('')
  const result = useResource(useCallback(async (signal) => (
    await api<{ data: Repertorio<CifraSummary>[] }>('/repertorios?includeAdminRepertorios=true', { signal })
  ).data, [api]))
  const repertorios = result.data?.filter(({ name }) => name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))

  return (
    <Page>
      <CollectionBanner title="Repertórios" icon="albums-outline" amber
        subtitle={result.data && (result.data.length === 1 ? '1 repertório salvo' : result.data.length + ' repertórios salvos')}>
        <Button label="Novo repertório" icon="add" variant="dark" onPress={() => open({ name: 'setlist-form' })} />
      </CollectionBanner>
      <Field placeholder="Buscar repertório" icon="search-outline" value={search} onChangeText={setSearch} />
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.subtitle}>{search.trim() ? 'Resultados' : 'Seus repertórios'}</Text>
        <Button label="Atualizar lista" icon="refresh-outline" compact onPress={result.reload} disabled={result.loading} />
      </View>
      {result.loading && <Loading />}
      {result.error && <Notice text={result.error} error />}
      {repertorios?.length === 0 && <Empty title="Nenhum repertório encontrado" icon="list-outline" />}
      {repertorios?.map((repertorio) => (
        <CardRow key={repertorio.id} title={repertorio.name} subtitle={repertorio.description || undefined} icon="list-outline"
          onPress={() => open({ name: 'setlist', id: repertorio.id })}>
          <Chip label={countSongs(repertorio.cifras.length)} />
          {downloads.some((item) => item.kind === 'repertorio' && item.data.id === repertorio.id) && <Chip label="Baixado" icon="checkmark-circle-outline" accent />}
        </CardRow>
      ))}
    </Page>
  )
}

export function Setlist({ id }: { id: string }) {
  const { styles } = useUI()
  const { api, user, downloads, open, back, save } = useWorkspace()
  const result = useResource(useCallback((signal) => getRepertorio(api, id, signal), [api, id]))
  const action = useAction()
  const repertorio = result.data
  if (!repertorio) {
    return <Page>{result.loading ? <Loading /> : <><Notice text={result.error || 'Repertório não encontrado.'} error />
      <Button label="Tentar novamente" onPress={result.reload} /></>}</Page>
  }

  const own = repertorio.userId === user.id
  const downloaded = downloads.some((item) => item.kind === 'repertorio' && item.data.id === id)
  const songs = toSongs(repertorio.cifras)

  function changeItem(item: RepertorioItem, method: 'DELETE' | 'PUT', body?: object) {
    return action.run(async () => {
      await api(base + id + '/cifras/' + item.cifraId, { method, body })
      result.reload()
    })
  }

  return (
    <Page>
      <Heading title={repertorio.name} subtitle={repertorio.description || countSongs(songs.length)} />
      <View style={styles.flow}>
        <Button label={downloaded ? 'Atualizar download' : 'Baixar repertório'} icon="download-outline" variant="primary"
          disabled={action.busy} onPress={() => action.run(async () => {
            const data = await getRepertorio(api, id)
            await save({ kind: 'repertorio', data, savedAt: new Date().toISOString() })
          }, 'Repertório completo disponível em Downloads.')} />
        <Button label="Imprimir" icon="print-outline" disabled={action.busy || !songs.length}
          onPress={() => action.run(() => printSongs(songs, repertorio.name))} />
      </View>
      {own && (
        <View style={styles.flow}>
          <Button label="Adicionar cifra" icon="add" onPress={() => open({ name: 'add-song', repertorioId: id, included: repertorio.cifras.map((item) => item.cifraId) })} />
          <Button label="Editar" icon="create-outline" onPress={() => open({ name: 'setlist-form', repertorio })} />
          <Button label="Excluir repertório" icon="trash-outline" variant="danger" compact disabled={action.busy}
            onPress={() => confirm('Excluir repertório?', `“${repertorio.name}” será removido do sistema.`, () => {
              void action.run(async () => { await api(base + id, { method: 'DELETE' }); back() })
            })} />
        </View>
      )}
      <ActionStatus action={action} />
      {!songs.length && <Empty title="O repertório está vazio" icon="list-outline" />}
      {repertorio.cifras.map((item, index) => (
        <CardRow title={item.cifra.title} subtitle={item.cifra.artist} key={item.id} icon="musical-note-outline"
          onPress={() => open({ name: 'viewer', songs, index })}
          action={own && (
            <View style={styles.flow}>
              <Button label="Mudar tom" icon="musical-note-outline" onPress={() => open({ name: 'change-key', repertorioId: id, item })} />
              <Button label="Subir cifra" compact icon="arrow-up" disabled={index === 0 || action.busy || result.loading}
                onPress={() => changeItem(item, 'PUT', { direction: 'up' })} />
              <Button label="Descer cifra" compact icon="arrow-down" disabled={index === songs.length - 1 || action.busy || result.loading}
                onPress={() => changeItem(item, 'PUT', { direction: 'down' })} />
              <Button label="Remover cifra do repertório" compact icon="remove-circle-outline" variant="danger" disabled={action.busy}
                onPress={() => confirm('Remover cifra?', item.cifra.title, () => { void changeItem(item, 'DELETE') }, 'Remover')} />
            </View>
          )}>
          <Chip label={'Tom ' + item.selectedKey} accent />
        </CardRow>
      ))}
    </Page>
  )
}

export function SetlistForm({ repertorio }: { repertorio?: { id: string; name: string; description: string | null } }) {
  const { api, back } = useWorkspace()
  const [name, setName] = useState(repertorio?.name || '')
  const [description, setDescription] = useState(repertorio?.description || '')
  const action = useAction()

  return (
    <Page>
      <Heading title={repertorio ? 'Editar repertório' : 'Novo repertório'} />
      <Field label="Nome" value={name} onChangeText={setName} />
      <Field label="Descrição" value={description} onChangeText={setDescription} multiline />
      <Button label="Salvar repertório" variant="primary" icon="save-outline" disabled={!name.trim() || action.busy}
        onPress={() => action.run(async () => {
          await api(repertorio ? base + repertorio.id : '/repertorios', {
            method: repertorio ? 'PUT' : 'POST',
            body: { name: name.trim(), description: description.trim() },
          })
          back()
        })} />
      <ActionStatus action={action} />
    </Page>
  )
}

export function AddSong({ repertorioId, included }: { repertorioId: string; included: string[] }) {
  const [selection, setSelection] = useState<Cifra>()
  return (
    <Page>
      <Heading title="Adicionar cifra" />
      {selection ? (
        <>
          <Button label="Escolher outra cifra" icon="chevron-back" onPress={() => setSelection(undefined)} />
          <ItemKeyForm repertorioId={repertorioId} cifra={selection} />
        </>
      ) : <CifraList excluded={included} onSelect={setSelection} />}
    </Page>
  )
}

export function ItemKeyForm({ repertorioId, cifra, item }: { repertorioId: string; cifra: Cifra; item?: RepertorioItem }) {
  const { styles } = useUI()
  const { api, back } = useWorkspace()
  const [key, setKey] = useState(item?.selectedKey || cifra.currentKey || cifra.originalKey || 'C')
  const action = useAction()

  return (
    <View style={styles.panel}>
      <Text style={styles.subtitle}>{cifra.title}</Text>
      <Choice label="Tom no repertório" value={key} choices={ALL_NOTES} onChange={setKey} />
      <Button label={item ? 'Salvar tom' : 'Adicionar ao repertório'} variant="primary" icon={item ? 'save-outline' : 'add'}
        disabled={action.busy} onPress={() => action.run(async () => {
          const path = base + repertorioId + '/cifras'
          await api(item ? path + '/' + item.cifraId : path, {
            method: item ? 'PUT' : 'POST',
            body: item ? { selectedKey: key } : { cifraId: cifra.id, selectedKey: key },
          })
          back()
        })} />
      <ActionStatus action={action} />
    </View>
  )
}

export function SavedSetlist({ id }: { id: string }) {
  const { styles } = useUI()
  const { downloads, open } = useWorkspace()
  const download = downloads.find((item) => item.kind === 'repertorio' && item.data.id === id)
  const action = useAction()
  if (!download || download.kind !== 'repertorio') return <Page><Notice text="Download indisponível." error /></Page>
  const repertorio = download.data
  const songs = toSongs(repertorio.cifras)
  return (
    <Page>
      <Heading title={repertorio.name} subtitle={repertorio.description || countSongs(songs.length)} />
      <View style={styles.flow}>
        <Chip label="Offline" icon="checkmark-circle-outline" accent />
        <Button label="Imprimir" icon="print-outline" disabled={action.busy || !songs.length}
          onPress={() => action.run(() => printSongs(songs, repertorio.name))} />
      </View>
      <ActionStatus action={action} />
      {!songs.length && <Empty title="O repertório está vazio" icon="list-outline" />}
      {repertorio.cifras.map((item, index) => (
        <CardRow key={item.id} title={item.cifra.title} subtitle={item.cifra.artist} icon="musical-note-outline"
          onPress={() => open({ name: 'viewer', songs, index, offline: true })}>
          <Chip label={'Tom ' + item.selectedKey} accent />
        </CardRow>
      ))}
    </Page>
  )
}
