import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import { getCifra, listCifras } from './api'
import type { Cifra, Tag } from './models'
import { useDebounced, useResource } from './use-resource'
import { ActionStatus, Button, CardRow, Chip, Empty, Field, Loading, Notice, Page, confirm, useUI, useAction } from './ui'
import { CollectionBanner } from './collection-banner'
import { guitarPhoto } from './artwork'
import { useWorkspace } from './workspace'

export function CifraList({ onSelect, excluded = [], manage = false }: {
  onSelect: (cifra: Cifra) => void
  excluded?: string[]
  manage?: boolean
}) {
  const { styles } = useUI()
  const { api, user, downloads, save, open } = useWorkspace()
  const [search, setSearch] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const query = useDebounced(search)
  const tagsQuery = selectedTags.join(',')
  const result = useResource(useCallback((signal) => listCifras(api, query, page, tagsQuery, manage, signal), [api, query, page, tagsQuery, manage]))
  const tags = useResource(useCallback(async (signal) => (
    await api<{ data: Tag[] }>('/tags?includeAdminTags=' + manage, { signal })
  ).data, [api, manage]))
  const action = useAction()
  const total = result.data?.pagination.total
  const filtering = !!query.trim() || selectedTags.length > 0
  const cifras = result.data?.data.filter((cifra) => !excluded.includes(cifra.id)) ?? []

  return (
    <>
      {manage && (
        <CollectionBanner title="Cifras" icon="musical-notes-outline" image={guitarPhoto}
          subtitle={!filtering && total !== undefined ? total + (total === 1 ? ' cifra na biblioteca' : ' cifras na biblioteca') : undefined}>
          {user.role === 'ADMIN' && <Button label="Nova cifra" icon="add" variant="primary" onPress={() => open({ name: 'cifra-editor' })} />}
        </CollectionBanner>
      )}
      <Field placeholder="Buscar por título ou artista" icon="search-outline" value={search} autoCorrect={false} onChangeText={(value) => { setSearch(value); setPage(1) }} />
      {!!tags.data?.length && (
        <View style={styles.field}>
          <Text style={styles.label}>Filtrar por etiquetas</Text>
          <View style={styles.flow}>
            {[...new Set(tags.data.map((item) => item.name))].map((name) => {
              const selected = selectedTags.includes(name)
              return (
                <Button key={name} label={name} variant={selected ? 'primary' : 'secondary'} selected={selected} size="small"
                  onPress={() => {
                    setPage(1)
                    setSelectedTags((current) => selected ? current.filter((tag) => tag !== name) : [...current, name])
                  }} />
              )
            })}
          </View>
        </View>
      )}
      {manage && (
        <View style={styles.heading}>
          <View style={styles.flex}>
            <Text accessibilityRole="header" style={styles.subtitle}>{filtering ? 'Resultados' : 'Biblioteca'}</Text>
            {filtering && total !== undefined && <Text style={styles.muted}>{total === 1 ? '1 cifra encontrada' : total + ' cifras encontradas'}</Text>}
          </View>
          <Button label="Atualizar lista" icon="refresh-outline" compact onPress={result.reload} disabled={result.loading} />
        </View>
      )}
      <ActionStatus action={action} />
      {result.loading && <Loading />}
      {result.error && <><Notice text={result.error} error /><Button label="Tentar novamente" icon="refresh-outline" onPress={result.reload} /></>}
      {result.data && !result.loading && (
        <>
          {!cifras.length && <Empty title="Nenhuma cifra nesta página" icon="musical-notes-outline" />}
          {cifras.map((cifra) => {
            const downloaded = downloads.some((item) => item.kind === 'cifra' && item.data.id === cifra.id)
            return (
              <CardRow key={cifra.id} title={cifra.title} subtitle={cifra.artist} icon="musical-note-outline" onPress={() => onSelect(cifra)}
                action={manage && (
                  <View style={styles.flow}>
                    <Button label={downloaded ? 'Atualizar download' : 'Baixar cifra'} icon={downloaded ? 'checkmark-circle-outline' : 'download-outline'}
                      disabled={action.busy} onPress={() => action.run(async () => {
                        const data = await getCifra(api, cifra.id)
                        await save({ kind: 'cifra', data, savedAt: new Date().toISOString() })
                      }, 'Cifra disponível em Downloads.')} />
                    {cifra.userId === user.id && (
                      <>
                        <Button compact label="Editar cifra" icon="create-outline" onPress={() => open({ name: 'cifra-editor', cifra })} />
                        <Button compact label="Excluir cifra" icon="trash-outline" variant="danger" disabled={action.busy}
                          onPress={() => confirm('Excluir cifra?', `“${cifra.title}” será removida do sistema e dos repertórios online.`, () => {
                            void action.run(async () => {
                              await api('/cifras/' + cifra.id, { method: 'DELETE' })
                              if (page > 1 && result.data?.data.length === 1) setPage(page - 1)
                              else result.reload()
                            })
                          })} />
                      </>
                    )}
                  </View>
                )}>
                {!!cifra.currentKey && <Chip label={'Tom ' + cifra.currentKey} accent />}
                {cifra.tags.map(({ tag: label }) => <Chip key={label.id} label={label.name} />)}
              </CardRow>
            )
          })}
          {result.data.pagination.pages > 1 && (
            <View style={styles.heading}>
              <Button label="Página anterior" icon="chevron-back" compact disabled={page <= 1} onPress={() => setPage(page - 1)} />
              <Text style={styles.muted}>Página {page} de {result.data.pagination.pages}</Text>
              <Button label="Próxima página" icon="chevron-forward" compact disabled={page >= result.data.pagination.pages} onPress={() => setPage(page + 1)} />
            </View>
          )}
        </>
      )}
    </>
  )
}

export function Library() {
  const { open } = useWorkspace()
  return (
    <Page>
      <CifraList manage onSelect={(cifra) => open({ name: 'viewer', songs: [{ cifra }] })} />
    </Page>
  )
}
