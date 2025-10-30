import React from 'react';
import type { Terminal } from '@xterm/xterm';
import './App.css';
import './index.css';
import LegalBanner from './components/LegalBanner';
import ControlPanel from './components/ControlPanel';
import ScreenView from './components/ScreenView';
import TerminalView from './components/TerminalView';
import LogsPanel from './components/LogsPanel';
import HelpOverlay from './components/HelpOverlay';
import { EmulatorController, type ImageSource } from './emulator/v86';
import { saveSnapshot, loadSnapshot, saveImage, loadImage, exportImage, clearStorage } from './storage/indexeddb';

const ALPINE_IMAGE_URL = 'https://dl-cdn.alpinelinux.org/alpine/v3.19/releases/x86/alpine-virt-3.19.5-x86.iso';
const ALPINE_IMAGE_NAME = 'alpine-virt-3.19.5-x86.iso';
const UBUNTU_IMAGE_URL = 'https://releases.ubuntu.com/24.04/ubuntu-24.04.3-desktop-amd64.iso';
const UBUNTU_IMAGE_NAME = 'ubuntu-24.04.3-desktop-amd64.iso';

function App() {
  const screenRef = React.useRef<HTMLDivElement | null>(null);
  const terminalRef = React.useRef<Terminal | null>(null);
  const logCursorRef = React.useRef(0);
  const metricsLoopRef = React.useRef<number | null>(null);
  const emulatorRef = React.useRef<EmulatorController | null>(null);

  const [logs, setLogs] = React.useState<string[]>([]);
  const [metrics, setMetrics] = React.useState({ cpuVirtPct: 0, fps: 0, bootProgress: 0, mips: 0 });
  const [paused, setPaused] = React.useState(false);
  const [networkEnabled, setNetworkEnabled] = React.useState(false);
  const [relayUrl, setRelayUrl] = React.useState('');
  const [status, setStatus] = React.useState<{ nicUp: boolean; ip?: string; pingMs?: number | null }>({ nicUp: false, ip: undefined, pingMs: null });
  const [downloadingAlpine, setDownloadingAlpine] = React.useState(false);
  const [downloadingUbuntu, setDownloadingUbuntu] = React.useState(false);
  const [sidePanelVisible, setSidePanelVisible] = React.useState(true);

  const pushLog = React.useCallback((msg: string) => {
    setLogs((prev) => [...prev.slice(-200), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  const flushLogsToTerminal = React.useCallback(() => {
    const term = terminalRef.current;
    if (!term) return;
    for (let i = logCursorRef.current; i < logs.length; i += 1) {
      term.writeln(logs[i]);
    }
    logCursorRef.current = logs.length;
  }, [logs]);

  const start = async () => {
    try {
      if (!screenRef.current) return;
      setMetrics((m) => ({ ...m, bootProgress: 0 }));
      const existing = await loadImage();
      let source: ImageSource | null = null;
      if (existing) {
        source = { type: existing.meta.type, buffer: existing.buffer };
      }
      if (!source) {
        pushLog('Nenhuma imagem encontrada. Importe um .img/.iso ou use "Baixar Alpine ISO" / "Baixar Ubuntu ISO".');
        return;
      }
      emulatorRef.current = new EmulatorController(screenRef.current, {
        onBootProgress: (p) => setMetrics((m) => ({ ...m, bootProgress: p })),
        onLog: pushLog,
        onNetworkStatus: (up, ip) => setStatus((s) => ({ ...s, nicUp: up, ip })),
      });
      await emulatorRef.current.start(source, networkEnabled, relayUrl);
      pushLog('Boot iniciado');
      const mode = emulatorRef.current.getNetworkMode();
      if (mode === 'fetch') {
        pushLog('Rede ativa via modo fetch (HTTPS pelo navegador). Teste com: curl https://example.com');
      } else if (mode === 'relay') {
        pushLog(`Rede ativa via relay: ${relayUrl?.trim() || '(URL personalizada)'}`);
      }
      loopMetrics();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      pushLog(`Erro ao iniciar: ${message}`);
    }
  };

  const loopMetrics = () => {
    if (metricsLoopRef.current !== null) return;
    metricsLoopRef.current = window.setInterval(() => {
      const emu = emulatorRef.current;
      if (emu) {
        const m = emu.getMetrics();
        setMetrics((prev) => ({ ...prev, cpuVirtPct: m.cpuVirtPct, fps: m.fps, mips: m.mips }));
      }
    }, 250);
  };

  React.useEffect(() => {
    return () => {
      if (metricsLoopRef.current !== null) {
        clearInterval(metricsLoopRef.current);
        metricsLoopRef.current = null;
      }
    };
  }, []);

  const shutdown = async () => {
    await emulatorRef.current?.shutdown();
  };
  const reset = () => {
    emulatorRef.current?.reset();
  };
  const pauseResume = () => {
    emulatorRef.current?.pauseResume();
    setPaused((p) => !p);
  };

  const handleToggleNetwork = React.useCallback((enabled: boolean) => {
    setNetworkEnabled(enabled);
    setStatus({ nicUp: false, ip: undefined, pingMs: null });
    if (!enabled) {
      pushLog('Rede desabilitada. Reinicie a VM para aplicar.');
    } else {
      pushLog('Rede será habilitada no próximo boot. Sem relay WSS, usamos modo fetch (HTTPS apenas).');
    }
  }, [pushLog, setStatus]);

  const handleSaveSnapshot = async () => {
    const emu = emulatorRef.current;
    if (!emu) return;
    const state = await emu.saveSnapshot();
    await saveSnapshot(state);
    pushLog('Snapshot salvo');
  };

  const handleLoadSnapshot = async () => {
    const emu = emulatorRef.current;
    if (!emu) return;
    const state = await loadSnapshot();
    if (!state) {
      pushLog('Nenhum snapshot salvo');
      return;
    }
    await emu.loadSnapshot(state);
    pushLog('Snapshot restaurado');
  };

  const downloadExternalImage = async (
    url: string,
    name: string,
    label: string,
    setBusy: React.Dispatch<React.SetStateAction<boolean>>,
  ) => {
    setBusy(true);
    try {
      pushLog(`Baixando ${label} (${name})... aguarde, o download pode demorar.`);
      const resp = await fetch(url, { mode: 'cors' });
      if (!resp.ok) {
        throw new Error(`status ${resp.status}`);
      }
      const buf = await resp.arrayBuffer();
      await saveImage(buf, { type: 'cdrom', name, size: buf.byteLength });
      pushLog(`Imagem ${label} salva (${(buf.byteLength / 1024 / 1024).toFixed(1)} MB). Clique Iniciar para boot.`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      pushLog(`Erro ao baixar ${label}: ${message}. Abrindo link para download manual...`);
      try {
        window.open(url, '_blank', 'noopener');
      } catch (openErr) {
        console.warn('Falha ao abrir download manual', openErr);
      }
      pushLog(`Após baixar ${label} manualmente, importe o arquivo via "Imagem .img/.iso".`);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadAlpine = async () => {
    if (downloadingAlpine) return;
    await downloadExternalImage(ALPINE_IMAGE_URL, ALPINE_IMAGE_NAME, 'Alpine ISO', setDownloadingAlpine);
  };

  const handleDownloadUbuntu = async () => {
    if (downloadingUbuntu) return;
    await downloadExternalImage(UBUNTU_IMAGE_URL, UBUNTU_IMAGE_NAME, 'Ubuntu ISO', setDownloadingUbuntu);
  };

  const handleTestNetwork = async () => {
    if (!networkEnabled) {
      pushLog('Rede desabilitada: ative a opção antes de testar.');
      return;
    }
    pushLog('Testando acesso HTTPS (https://httpbin.org/get)...');
    try {
      const resp = await fetch('https://httpbin.org/get', { mode: 'cors' });
      if (!resp.ok) {
        throw new Error(`status ${resp.status}`);
      }
      const json = await resp.json();
      pushLog(`HTTP fetch OK. Seu IP externo: ${json.origin}`);
      pushLog('Dentro do Alpine execute: udhcpc -i eth0 && echo "nameserver 1.1.1.1" >> /etc/resolv.conf && apk add curl');
      pushLog('Em seguida teste: curl https://httpbin.org/get (ping/icmp não funciona no modo fetch).');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      pushLog(`Falha no teste HTTPS: ${message}`);
    }
  };

  const handleImportImage = async (file: File) => {
    const buf = await file.arrayBuffer();
    const type: 'hda' | 'cdrom' = file.name.endsWith('.iso') ? 'cdrom' : 'hda';
    await saveImage(buf, { type, name: file.name, size: file.size });
    pushLog(`Imagem importada: ${file.name} (${Math.round(file.size / 1024 / 1024)} MB)`);
  };

  const handleExportImage = async () => {
    const blob = await exportImage();
    if (!blob) {
      pushLog('Nenhuma imagem para exportar');
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'alpine-image.bin';
    a.click();
    URL.revokeObjectURL(a.href);
    pushLog('Imagem exportada');
  };

  const handleClearStorage = async () => {
    await clearStorage();
    pushLog('IndexedDB limpo');
  };

  React.useEffect(() => {
    pushLog('Pronto. Importe uma imagem Alpine i386 mínima e clique Iniciar.');
    pushLog('Dica: use "Baixar Alpine ISO" ou "Baixar Ubuntu ISO" para obter imagens automaticamente.');
    pushLog('Rede: habilite a opção nas configs. Sem relay, usamos modo fetch (HTTPS apenas) — execute "udhcpc -i eth0" dentro do Alpine para obter IP.');
  }, [pushLog]);

  React.useEffect(() => {
    flushLogsToTerminal();
  }, [flushLogsToTerminal]);

  const appClass = sidePanelVisible ? 'app' : 'app screen-only';

  return (
    <div className={appClass}>
      <LegalBanner />
      <ControlPanel
        onStart={start}
        onShutdown={shutdown}
        onReset={reset}
        onPauseResume={pauseResume}
        paused={paused}
        onSaveSnapshot={handleSaveSnapshot}
        onLoadSnapshot={handleLoadSnapshot}
        onClearStorage={handleClearStorage}
        onDownloadAlpine={handleDownloadAlpine}
        downloadingAlpine={downloadingAlpine}
        onDownloadUbuntu={handleDownloadUbuntu}
        downloadingUbuntu={downloadingUbuntu}
        onTestNetwork={handleTestNetwork}
        sidePanelVisible={sidePanelVisible}
        onToggleSidePanel={() => setSidePanelVisible((p) => !p)}
        onImportImage={handleImportImage}
        onExportImage={handleExportImage}
        networkEnabled={networkEnabled}
        onToggleNetwork={handleToggleNetwork}
        relayUrl={relayUrl}
        onRelayUrlChange={setRelayUrl}
        status={status}
        metrics={metrics}
      />
      <div className="workspace">
        <ScreenView ref={screenRef} />
        {sidePanelVisible && (
          <div className="side-panel">
            <TerminalView
              onReady={(term) => {
                term.writeln('Console local (logs e ajuda). Não é shell da VM.');
                terminalRef.current = term;
                logCursorRef.current = 0;
                flushLogsToTerminal();
              }}
            />
            <LogsPanel logs={logs} />
            <HelpOverlay />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
