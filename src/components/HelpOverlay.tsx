const networkScript = `#!/bin/sh
set -e

log() { printf '[setup-network] %s\\n' "$*"; }

log 'Carregando módulos da placa NE2000 (v86)…'
modprobe 8390 2>/dev/null || true
modprobe ne2k-pci 2>/dev/null || true

IFACE="$1"
if [ -z "$IFACE" ]; then
  IFACE="$(ip -o link show | awk -F': ' '!/ lo:/{print $2; exit}')"
fi

if [ -z "$IFACE" ]; then
  log 'Nenhuma interface detectada. Verifique com "ip link".'
  exit 1
fi

log "Usando interface: $IFACE"
ip link set "$IFACE" up
log 'Solicitando DHCP (udhcpc)…'
udhcpc -i "$IFACE" -q -s /usr/share/udhcpc/default.script

log 'Configurando DNS (1.1.1.1)…'
grep -q 'nameserver 1.1.1.1' /etc/resolv.conf || echo 'nameserver 1.1.1.1' >> /etc/resolv.conf

CMD=""
if command -v curl >/dev/null 2>&1; then
  CMD="curl -sS https://httpbin.org/get >/dev/null"
else
  CMD="wget -qO- https://httpbin.org/get >/dev/null"
fi

log 'Testando HTTPS…'
if sh -c "$CMD"; then
  log 'Rede fetch operacional. Ping/SSH requerem relay WSS.'
else
  log 'Falha no teste HTTPS.'
fi
`;

export default function HelpOverlay() {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(networkScript);
      alert('Script copiado! Cole em /root/setup-network.sh dentro do Alpine.');
    } catch (err) {
      alert('Não foi possível copiar automaticamente. Copie manualmente do README.');
      console.warn('Clipboard copy failed', err);
    }
  };

  return (
    <div className="help" aria-label="Ajuda">
      <b>Guia rápido</b>
      <ul>
        <li>Iniciar Alpine: clique em <em>Iniciar Alpine</em> após importar ou baixar uma ISO.</li>
        <li>Ctrl+Alt+Del virtual: utilize o botão <em>Reset</em>.</li>
        <li>Copiar/colar: foque o terminal, use Ctrl+C / Ctrl+V do navegador.</li>
      </ul>
      <b>Comandos de rede (modo fetch)</b>
      <ul>
        <li><code>udhcpc -i eth0</code> — solicita IP via DHCP.</li>
        <li><code>echo "nameserver 1.1.1.1" &gt;&gt; /etc/resolv.conf</code> — adiciona DNS público.</li>
        <li><code>apk add curl</code> — instala utilitário HTTP.</li>
        <li><code>curl https://httpbin.org/get</code> — testa conectividade HTTPS.</li>
        <li>Ping/SSH requerem relay WSS: configure no painel e reinicie a VM.</li>
      </ul>
      <b>Downloads &amp; snapshots</b>
      <ul>
        <li>Use os botões “Baixar Alpine/Ubuntu ISO”. Se falhar, abrimos o link em nova aba.</li>
        <li>Snapshots salvam o estado no IndexedDB — lembre-se de restaurar após recarregar.</li>
        <li><code>lsblk</code> e <code>mount</code> ajudam a identificar discos/partições.</li>
      </ul>
      <button className="btn btn-ghost" style={{ justifySelf: 'start' }} onClick={handleCopy}>
        Copiar script de rede
      </button>
    </div>
  );
}
