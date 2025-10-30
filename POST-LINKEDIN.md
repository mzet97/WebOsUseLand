# Emulador Alpine/Ubuntu no Navegador (Powered by v86)

🚀 Hoje compartilho um upgrade bacana no **WebOsUseLand**: agora o projeto roda Alpine Linux ou Ubuntu 24.04 LTS direto no navegador, com visual *retro hacker* e UX simplificada para quem quer experimentar Linux sem sair do browser.

## O que foi implementado
- 🎨 **Nova identidade visual** em verde neon, inspirada nos terminais do início dos anos 2000.
- 💾 **Downloads automáticos** das ISOs (`alpine-virt-3.19.5-x86` e `ubuntu-24.04.3-desktop-amd64`). Se a origem bloquear, o link abre em outra aba para download manual.
- ⏱️ **Painel reorganizado** por sessões (VM, snapshots, disco, rede), com métricas em tempo real e atalhos rápidos.
- 🌐 **Modo fetch** com botão de teste HTTPS e script pronto para configurar a rede dentro do Alpine (clipboard com um clique).
- 🧩 **Componente drag-and-drop** para importar ISOs locais com facilidade.

## Por que isso importa
- Ideal para aulas, workshops ou demonstrações rápidas de Linux sem instalar nada.
- Facilidade de compartilhar ambientes com alunos/colegas: basta abrir o link e escolher a ISO.
- Design intencionalmente “nostálgico” para reforçar a sensação de terminal *cyberpunk*.

## Próximos passos
- Explorar um relay WSS público para liberar ping/ssh (modo fetch já atende HTTP/HTTPS).
- Adicionar scripts de automação (ex.: provisionar pacote e repositórios pré-configurados).

🔗 Repositório: `https://github.com/seu-usuario/WebOsUseLand` (ajuste para o seu link)

Curtiu? Comente como você usaria um Linux completo direto do navegador ou compartilhe com quem vai se divertir com esse playground hacker. 🤖💚
