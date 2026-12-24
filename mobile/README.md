# Sistema de Cifras para iOS e Android

O aplicativo Expo usa a mesma API e as mesmas contas do site. Cifras, etiquetas, repertórios e seus tons são compartilhados pelo servidor.

## Rodar em desenvolvimento

1. Na raiz do repositório, instale as dependências com `pnpm install`. Configure `DATABASE_URL` e `NEXTAUTH_SECRET` no `.env` e suba o banco conforme o README da raiz. Gere um segredo para o ambiente com `openssl rand -hex 32`.
2. Na raiz, rode `pnpm dev --hostname 0.0.0.0`.
3. Copie `mobile/.env.example` para `mobile/.env` e ajuste `EXPO_PUBLIC_API_URL` para a URL base do servidor, sem `/api`.
4. Rode `pnpm --dir mobile install` e `pnpm --dir mobile start` com Node.js 22. Para abrir em um simulador compatível com o SDK 58, use `pnpm --dir mobile ios` ou `pnpm --dir mobile android`.

No iOS Simulator, use `http://127.0.0.1:3000` para um servidor local. No Android Emulator, use `http://10.0.2.2:3000`. Em um celular real, use o IP do computador na mesma rede ou a URL HTTPS do site atualizado. Builds de distribuição exigem HTTPS. A API atualizada deve estar implantada antes de distribuir o app.

A atualização do mecanismo de sessão exige que as contas abertas no site façam login novamente.

## Aparência

Na aba **Conta**, escolha **Sistema**, **Claro** ou **Escuro**. O botão com a lua ou o sol no topo alterna entre os temas. A preferência é salva no aparelho.

## Usar offline

- Entre com sua conta e, com internet, toque em **Baixar cifra** ou **Baixar repertório**. O repertório inclui todas as cifras que você pode acessar, na ordem definida, com o tom selecionado para cada uma.
- Abra a aba **Downloads** sem conexão. As cópias ficam no aparelho e voltam a aparecer quando você entra com a mesma conta. Você pode ler, transpor e navegar pelas cifras de um repertório baixado.
- Use **Atualizar download** para obter as últimas mudanças do servidor. Criar, editar e excluir itens do servidor exige conexão. **Remover download** apaga somente a cópia do aparelho.

## Verificar

- `pnpm --dir mobile typecheck`
- `pnpm --dir mobile exec expo export --platform all`
- Crie um repertório no site e outro no app. Adicione cifras em tons diferentes, mude a ordem, baixe os dois no app e teste após fechar e reabrir o app sem acesso ao servidor.
