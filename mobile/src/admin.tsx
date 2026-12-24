import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import type { Pagination, User } from './models'
import { useDebounced, useResource } from './use-resource'
import { ActionStatus, Button, CardRow, Chip, Choice, Empty, Field, Heading, Loading, Notice, Page, confirm, useUI, useAction } from './ui'
import { useWorkspace } from './workspace'

type Account = User & { _count: { cifras: number; repertorios: number } }

export function Users() {
  const { styles } = useUI()
  const { api, user } = useWorkspace()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('Todos')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Account | 'new'>()
  const query = useDebounced(search)
  const result = useResource(useCallback((signal) => {
    const params = new URLSearchParams({ page: String(page), search: query })
    if (role !== 'Todos') params.set('role', role)
    return api<{ users: Account[]; pagination: Pagination }>('/admin/users?' + params.toString(), { signal })
  }, [api, page, query, role]))
  const action = useAction()

  if (editing) {
    return <AccountForm account={editing === 'new' ? undefined : editing} onBack={() => setEditing(undefined)}
      onSaved={() => { setEditing(undefined); setPage(1); result.reload() }} />
  }

  return (
    <Page>
      <Heading title="Usuários" actions={<Button label="Novo" icon="add" variant="primary" onPress={() => setEditing('new')} />} />
      <Field placeholder="Buscar por nome ou e-mail" value={search} onChangeText={(value) => { setSearch(value); setPage(1) }} />
      <Choice label="Perfil" value={role} choices={['Todos', 'USER', 'ADMIN']} onChange={(value) => { setRole(value); setPage(1) }} />
      {result.loading && <Loading />}
      {result.error && <><Notice error text={result.error} /><Button label="Tentar novamente" onPress={result.reload} /></>}
      <ActionStatus action={action} />
      {result.data?.users.length === 0 && <Empty title="Nenhum usuário encontrado" icon="people-outline" />}
      {result.data?.users.map((account) => (
        <CardRow key={account.id} title={account.name || account.email} subtitle={account.email} icon="person-outline"
          onPress={() => setEditing(account)}
          action={account.id !== user.id && (
            <View style={styles.flow}>
              <Button label="Excluir usuário" icon="trash-outline" variant="danger" disabled={action.busy}
                onPress={() => confirm('Excluir usuário?', 'A conta e os dados associados serão removidos do sistema.', () => {
                  void action.run(async () => {
                    await api('/admin/users/' + account.id, { method: 'DELETE' })
                    if (page > 1 && result.data?.users.length === 1) setPage(page - 1)
                    else result.reload()
                  })
                })} />
            </View>
          )}>
          <Chip label={account.role} />
          <Chip label={account._count.cifras + ' cifras'} />
          <Chip label={account._count.repertorios + ' repertórios'} />
        </CardRow>
      ))}
      {result.data && result.data.pagination.pages > 1 && (
        <View style={styles.heading}>
          <Button label="Página anterior" icon="chevron-back" compact disabled={page <= 1} onPress={() => setPage(page - 1)} />
          <Text style={styles.muted}>Página {page} de {result.data.pagination.pages}</Text>
          <Button label="Próxima página" icon="chevron-forward" compact disabled={page >= result.data.pagination.pages} onPress={() => setPage(page + 1)} />
        </View>
      )}
    </Page>
  )
}

function AccountForm({ account, onBack, onSaved }: { account?: Account; onBack: () => void; onSaved: () => void }) {
  const { styles } = useUI()
  const { api } = useWorkspace()
  const [name, setName] = useState(account?.name || '')
  const [email, setEmail] = useState(account?.email || '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<User['role']>(account?.role || 'USER')
  const action = useAction()

  return (
    <Page>
      <Heading title={account ? 'Editar usuário' : 'Novo usuário'} />
      <Field label="Nome" value={name} onChangeText={setName} />
      <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label={account ? 'Nova senha (opcional)' : 'Senha'} value={password} onChangeText={setPassword} secureTextEntry />
      <Choice label="Perfil" value={role} choices={['USER', 'ADMIN']} onChange={setRole} />
      <View style={styles.flow}>
        <Button label="Cancelar" onPress={onBack} />
        <Button label="Salvar usuário" icon="save-outline" variant="primary"
          disabled={action.busy || name.trim().length < 2 || !email.trim() || ((!account || !!password) && password.length < 6)}
          onPress={() => action.run(async () => {
            await api(account ? '/admin/users/' + account.id : '/admin/users', {
              method: account ? 'PUT' : 'POST', body: { name: name.trim(), email: email.trim(), role, ...(password && { password }) },
            })
            onSaved()
          })} />
      </View>
      <ActionStatus action={action} />
    </Page>
  )
}
