# WebOsUseLand

Interface web construída com React + Vite para executar um sistema operacional x86 dentro do navegador usando o emulador [v86](https://github.com/copy/v86).

## Pré-requisitos
- Node.js 18 ou superior
- npm 9+

Instale dependências com:

```bash
npm install
```

## Scripts úteis
- `npm run dev` – inicia o servidor de desenvolvimento Vite em `http://localhost:5173`
- `npm run build` – gera o bundle de produção (`tsc -b` + `vite build`)
- `npm run preview` – serve o bundle de produção para validação manual
- `npm run lint` – roda a configuração de ESLint do projeto

## Assets do emulador
Os binários essenciais do v86 (WebAssembly, BIOS VGA/SeaBIOS e `libv86.js`) são versionados em `public/assets/v86/`. O build não depende de downloads adicionais e o Service Worker pré-carrega esses arquivos para uso offline.

O script `postinstall` já executa `npm run sync:v86` após `npm install`.

Após atualizar `v86`, sincronize os assets rodando:

```bash
npm run sync:v86
# (opcional) atualize as BIOS, se necessário
curl -fsSL https://copy.sh/v86/bios/seabios.bin -o public/assets/v86/seabios.bin
curl -fsSL https://copy.sh/v86/bios/vgabios.bin -o public/assets/v86/vgabios.bin
```

## Imagens de disco
Ao abrir a aplicação:
1. Utilize **Importar imagem** para carregar um `.img` ou `.iso` localmente, ou
2. Clique em **Baixar Alpine ISO** para fazer o download automático da imagem oficial `alpine-virt-3.19.5-x86.iso` (≈150 MB) diretamente para o IndexedDB.
3. Clique em **Baixar Ubuntu ISO** para trazer `ubuntu-24.04.3-desktop-amd64.iso` (≈4.7 GB). Esse download é bem maior e pode demorar.
   - Caso o servidor externo retorne erro (ex.: 503), o link será aberto em uma nova aba para download manual; depois basta importar a ISO pelo painel.

As imagens ficam guardadas no navegador via IndexedDB (somente uma por vez). Sempre que baixar uma nova ISO ela substituirá a anterior. Use **Limpar storage** para remover tudo.

Para Alpine Linux ou Ubuntu LTS, baixe manualmente uma ISO compatível ou use os botões de download automático do painel.

## Rede e snapshots
- Ao habilitar a rede sem informar relay, o emulador usa o modo *fetch* do v86 (HTTPS através do `fetch` do navegador). Isso cobre utilitários como `wget`/`curl` em endpoints HTTPS.
- Para acesso TCP completo (ssh, apk index remoto, etc.) configure um relay WSS próprio acessível a partir do navegador.
- Snapshots salvam/restauram o estado da VM para o IndexedDB, permitindo retomar a sessão posteriormente.

## Notas de desenvolvimento
- Mantemos logs no painel lateral e no terminal local para facilitar depuração.
- O layout principal está em `src/index.css`; evite reintroduzir o `App.css` padrão do Vite.
# WebOsUseLand
