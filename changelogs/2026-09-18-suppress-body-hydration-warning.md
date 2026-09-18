# suppressHydrationWarning no body

**Data:** 2026-09-18

## Objetivo
Evitar o overlay de hidratação no Next.js 15 quando extensões do Chrome (ex.: ColorZilla) alteram o `<body>` antes do React hidratar.

## Mudanças
- `suppressHydrationWarning` no `<body>` de `app/layout.tsx` (o `<html>` já tinha).

## Arquivos
- `app/layout.tsx`
