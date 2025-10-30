import React from 'react';
import FileDropInput from './FileDropInput';

type ControlPanelProps = {
  onStart: () => void;
  onShutdown: () => void;
  onReset: () => void;
  onPauseResume: () => void;
  paused: boolean;
  onSaveSnapshot: () => void;
  onLoadSnapshot: () => void;
  onClearStorage: () => void;
  onDownloadAlpine: () => void;
  downloadingAlpine: boolean;
  onDownloadUbuntu: () => void;
  downloadingUbuntu: boolean;
  onTestNetwork: () => void;
  sidePanelVisible: boolean;
  onToggleSidePanel: () => void;
  onImportImage: (file: File) => void;
  onExportImage: () => void;
  networkEnabled: boolean;
  onToggleNetwork: (enabled: boolean) => void;
  relayUrl: string;
  onRelayUrlChange: (url: string) => void;
  status: {
    nicUp: boolean;
    ip?: string;
    pingMs?: number | null;
  };
  metrics: {
    cpuVirtPct: number;
    fps: number;
    bootProgress: number;
    mips: number;
  };
};

type PanelSectionProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

function PanelSection({ title, subtitle, children }: PanelSectionProps) {
  return (
    <section className="panel-section">
      <header>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </header>
      <div className="panel-section__body">{children}</div>
    </section>
  );
}

export default function ControlPanel(props: ControlPanelProps) {
  return (
    <aside className="panel" aria-label="Painel de controle">
      <PanelSection
        title="Máquina Virtual"
        subtitle="Controle inicialização e estado da VM"
      >
        <div className="panel-grid three">
          <button className="btn btn-primary" onClick={props.onStart}>Iniciar Alpine</button>
          <button className="btn" onClick={props.onShutdown}>Shutdown</button>
          <button className="btn" onClick={props.onReset}>Reset</button>
          <button className="btn" onClick={props.onPauseResume}>{props.paused ? 'Retomar' : 'Pausar'}</button>
          <button className="btn" onClick={props.onToggleSidePanel}>
            {props.sidePanelVisible ? 'Ocultar painel lateral' : 'Mostrar painel lateral'}
          </button>
        </div>
        <dl className="metrics">
          <div>
            <dt>Progresso de boot</dt>
            <dd>{Math.round(props.metrics.bootProgress * 100)}%</dd>
          </div>
          <div>
            <dt>CPU host</dt>
            <dd>{Math.round(props.metrics.cpuVirtPct)}%</dd>
          </div>
          <div>
            <dt>MIPS</dt>
            <dd>{props.metrics.mips.toFixed(1)}</dd>
          </div>
          <div>
            <dt>Timer FPS</dt>
            <dd>{Math.round(props.metrics.fps)}</dd>
          </div>
        </dl>
      </PanelSection>

      <PanelSection
        title="Snapshots"
        subtitle="Salve ou restaure o estado atual"
      >
        <div className="panel-grid two">
          <button className="btn" onClick={props.onSaveSnapshot}>Salvar snapshot</button>
          <button className="btn" onClick={props.onLoadSnapshot}>Restaurar snapshot</button>
        </div>
      </PanelSection>

      <PanelSection
        title="Imagens de disco"
        subtitle="Importe ou baixe ISOs compatíveis"
      >
        <FileDropInput
          label="Importar ISO local (.img/.iso)"
          accept=".img,.iso"
          onFile={(file) => props.onImportImage(file)}
        />

        <div className="panel-grid">
          <button className="btn" onClick={props.onDownloadAlpine} disabled={props.downloadingAlpine}>
            {props.downloadingAlpine ? 'Baixando Alpine...' : 'Baixar Alpine ISO'}
          </button>
          <button className="btn" onClick={props.onDownloadUbuntu} disabled={props.downloadingUbuntu}>
            {props.downloadingUbuntu ? 'Baixando Ubuntu...' : 'Baixar Ubuntu ISO'}
          </button>
        </div>
        <p className="meta">
          Se o download automático falhar, abriremos o link em nova aba para baixar manualmente e importar.
        </p>
        <button className="btn" onClick={props.onExportImage}>Exportar imagem atual</button>
        <button className="btn btn-ghost" onClick={props.onClearStorage}>Limpar storage (IndexedDB)</button>
      </PanelSection>

      <PanelSection
        title="Rede"
        subtitle="Modo fetch (HTTPS) ou relay WSS"
      >
        <label className="toggle">
          <input
            type="checkbox"
            checked={props.networkEnabled}
            onChange={(e) => props.onToggleNetwork(e.target.checked)}
          />
          <span>Habilitar rede</span>
        </label>
        <p className="meta">
          Sem relay WSS usamos modo fetch (HTTPS via navegador). Para TCP completo informe um relay WSS próprio.
        </p>
        <input
          className="input"
          type="url"
          placeholder="wss://relay.exemplo"
          value={props.relayUrl}
          onChange={(e) => props.onRelayUrlChange(e.target.value)}
        />
        <dl className="status-grid">
          <div>
            <dt>NIC</dt>
            <dd>{props.status.nicUp ? 'up' : 'down'}</dd>
          </div>
          <div>
            <dt>IP</dt>
            <dd>{props.status.ip ?? '-'}</dd>
          </div>
          <div>
            <dt>Ping</dt>
            <dd>{props.status.pingMs != null ? `${props.status.pingMs} ms` : '-'}</dd>
          </div>
        </dl>
        <button className="btn" onClick={props.onTestNetwork}>Testar conexão HTTPS</button>
      </PanelSection>

      <PanelSection
        title="Atalhos rápidos"
        subtitle="Comandos recomendados dentro do Alpine"
      >
        <ul className="shortcut-list">
          <li><strong>Ctrl+Alt+Del</strong>: use o botão Reset</li>
          <li><code>udhcpc -i eth0</code> — obtém IP via DHCP</li>
          <li><code>echo "nameserver 1.1.1.1" &gt;&gt; /etc/resolv.conf</code> — ajusta DNS</li>
          <li><code>apk add curl</code> — instala utilitário HTTP</li>
          <li><code>curl https://httpbin.org/get</code> — testa rede em modo fetch</li>
          <li><code>lsblk</code> / <code>mount</code> — inspeciona discos e monta partições</li>
          <li><code>reboot</code> — reinicia a VM</li>
        </ul>
      </PanelSection>
    </aside>
  );
}
