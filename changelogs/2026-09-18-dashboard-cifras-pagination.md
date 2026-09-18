# Paginação de cifras no dashboard

**Data:** 2026-09-18

## Objetivo
Carregar a lista de cifras da página principal em páginas de 12 itens, com busca e tags aplicadas no servidor e estado na URL.

## Mudanças
- `GET /api/cifras` aceita `page`, `limit` (default 12, teto 50) e `tags` (CSV, lógica OU). Sem `page`, continua devolvendo a lista completa (repertório).
- Busca por `search` filtra só título e artista.
- Filtro de tag corrigido para `tags.some.tag.name` (relação `CifraTag`).
- Dashboard sincroniza `page`, `search` e `tags` na URL; busca com debounce de 400 ms; troca de filtro volta para a página 1.
- Paginação shadcn (Anterior / Próxima / números) abaixo do grid.
- Contador “Mostrando X–Y de Z cifras”.

## Arquivos
- `app/api/cifras/route.ts`
- `app/dashboard/page.tsx`
- `components/ui/pagination.tsx`
