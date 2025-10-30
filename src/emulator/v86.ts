// Obtém V86/V86Starter do global (injetado por libv86.js)
type DiskSource = { url: string; async: true } | { buffer: ArrayBuffer };

type V86Config = {
  wasm_path: string;
  memory_size: number;
  vga_memory_size: number;
  screen_container: HTMLElement;
  bios: { url: string };
  vga_bios: { url: string };
  hda?: DiskSource;
  cdrom?: DiskSource;
  autostart: boolean;
  network_relay_url?: string;
  net_device?: {
    type: 'ne2k';
    id?: number;
    mac?: string;
    router_ip?: string;
    vm_ip?: string;
  };
};

type V86StarterConstructor = new (config: V86Config) => V86Instance;

type V86Listener = (...args: unknown[]) => void;

type V86Instance = {
  add_listener: (event: string, handler: V86Listener) => void;
  save_state: () => Promise<ArrayBuffer>;
  restore_state: (state: ArrayBuffer) => Promise<void>;
  stop: () => void;
  restart: () => void;
  run: () => void;
  get_instruction_counter: () => number;
};

const getV86Starter = (): V86StarterConstructor | undefined => {
  const global = globalThis as { V86Starter?: V86StarterConstructor; V86?: V86StarterConstructor };
  return global.V86Starter ?? global.V86;
};

export type ImageSource = { type: 'hda' | 'cdrom'; url?: string; buffer?: ArrayBuffer };

export type EmulatorEvents = {
  onBootProgress?: (p: number) => void;
  onLog?: (msg: string) => void;
  onNetworkStatus?: (up: boolean, ip?: string) => void;
};

export class EmulatorController {
  private emulator: V86Instance | null = null;
  private screenContainer: HTMLElement;
  private networkRelayUrl: string | null = null;
  private networkMode: 'none' | 'fetch' | 'relay' = 'none';
  private paused = false;
  private lastTick = performance.now();
  private fps = 0;
  private cpuVirtPct = 0;
  private mips = 0;
  private lastInstrSample = performance.now();
  private lastInstrCount = 0;
  private cpuRunStartedAt: number | null = null;
  private cpuActiveMs = 0;
  private lastCpuSample = performance.now();
  private events: EmulatorEvents;
  private wasmPath = '/assets/v86/v86.wasm';

  constructor(screenContainer: HTMLElement, events: EmulatorEvents = {}) {
    this.screenContainer = screenContainer;
    this.events = events;
  }

  async start(image: ImageSource, enableNetwork: boolean, relayUrl?: string) {
    const trimmedRelay = relayUrl?.trim();
    this.networkRelayUrl = enableNetwork ? (trimmedRelay && trimmedRelay.length ? trimmedRelay : 'fetch') : null;
    this.networkMode = this.networkRelayUrl ? (this.networkRelayUrl === 'fetch' ? 'fetch' : 'relay') : 'none';
    const disk = this.createDiskSource(image);
    if (!disk) {
      throw new Error('Imagem inválida: forneça buffer ou URL');
    }
    const V = getV86Starter();
    if (!V) {
      throw new Error('V86/V86Starter não carregado (verifique /assets/v86/libv86.js e ordem de scripts em index.html)');
    }

    this.emulator = new V({
      wasm_path: this.wasmPath,
      memory_size: 128 * 1024 * 1024,
      vga_memory_size: 8 * 1024 * 1024,
      screen_container: this.screenContainer,
      bios: { url: '/assets/v86/seabios.bin' },
      vga_bios: { url: '/assets/v86/vgabios.bin' },
      hda: image.type === 'hda' ? disk : undefined,
      cdrom: image.type === 'cdrom' ? disk : undefined,
      autostart: true,
      network_relay_url: this.networkRelayUrl || undefined,
      net_device: this.networkMode === 'fetch'
        ? {
            type: 'ne2k',
            id: 0,
            mac: '52:54:00:12:34:56',
            router_ip: '10.0.2.2',
            vm_ip: '10.0.2.15',
          }
        : undefined,
    });

    this.lastInstrCount = this.emulator.get_instruction_counter();
    this.lastInstrSample = performance.now();
    this.lastCpuSample = this.lastInstrSample;
    this.cpuActiveMs = 0;
    this.cpuRunStartedAt = null;

    this.emulator.add_listener('emulator-started', () => this.events.onLog?.('Emulador iniciado.'));

    this.emulator.add_listener('cpu-run-started', () => {
      this.cpuRunStartedAt = performance.now();
      this.events.onLog?.('CPU started');
    });

    this.emulator.add_listener('cpu-run-stopped', () => {
      if (this.cpuRunStartedAt !== null) {
        this.cpuActiveMs += performance.now() - this.cpuRunStartedAt;
        this.cpuRunStartedAt = null;
      }
    });

    this.emulator.add_listener('screen-update', () => {
      const now = performance.now();
      const dt = now - this.lastTick;
      this.lastTick = now;
      this.fps = 1000 / (dt || 16);
      this.events.onBootProgress?.(0.9);
    });

    if (this.networkMode === 'fetch') {
      this.events.onNetworkStatus?.(true, '10.0.2.15');
    } else if (this.networkMode === 'relay') {
      this.events.onNetworkStatus?.(true);
    } else {
      this.events.onNetworkStatus?.(false);
    }
  }

  getMetrics() {
    if (!this.emulator) {
      return { fps: this.fps, cpuVirtPct: this.cpuVirtPct, mips: this.mips };
    }

    const now = performance.now();
    const elapsedInstr = now - this.lastInstrSample;
    if (elapsedInstr >= 200) {
      const currentInstr = this.emulator.get_instruction_counter();
      const diff = currentInstr - this.lastInstrCount;
      this.lastInstrCount = currentInstr;
      const safeElapsed = elapsedInstr || 1;
      this.mips = Math.max(0, diff / safeElapsed / 1000);
      this.lastInstrSample = now;
    }

    let activeMs = this.cpuActiveMs;
    if (this.cpuRunStartedAt !== null) {
      activeMs += now - this.cpuRunStartedAt;
      this.cpuRunStartedAt = now;
    }
    const elapsedCpu = now - this.lastCpuSample;
    if (elapsedCpu > 0) {
      this.cpuVirtPct = Math.min(100, Math.max(0, (activeMs / elapsedCpu) * 100));
      this.cpuActiveMs = 0;
      this.lastCpuSample = now;
    }

    return { fps: this.fps, cpuVirtPct: this.cpuVirtPct, mips: this.mips };
  }

  getNetworkMode() {
    return this.networkMode;
  }

  async saveSnapshot(): Promise<ArrayBuffer> {
    if (!this.emulator) throw new Error('Emulador não iniciado');
    const state = await this.emulator.save_state();
    this.events.onLog?.('Snapshot salvo');
    return state;
  }

  async loadSnapshot(state: ArrayBuffer) {
    if (!this.emulator) throw new Error('Emulador não iniciado');
    await this.emulator.restore_state(state);
    this.events.onLog?.('Snapshot restaurado');
  }

  async shutdown() {
    if (!this.emulator) return;
    try {
      this.emulator.stop();
      this.events.onLog?.('Shutdown solicitado');
    } catch (err) {
      console.warn('Falha ao solicitar shutdown do v86', err);
    }
  }

  reset() {
    if (!this.emulator) return;
    try {
      this.emulator.restart();
      this.events.onLog?.('Reset solicitado');
    } catch (err) {
      console.warn('Falha ao executar reset no v86', err);
    }
  }

  pauseResume() {
    if (!this.emulator) return;
    if (this.paused) {
      this.emulator.run();
      this.paused = false;
      this.events.onLog?.('Execução retomada');
    } else {
      this.emulator.stop();
      this.paused = true;
      this.events.onLog?.('Execução pausada');
    }
  }

  private createDiskSource(image: ImageSource): DiskSource | undefined {
    if (image.url) {
      return { url: image.url, async: true as const };
    }
    if (image.buffer) {
      return { buffer: image.buffer };
    }
    return undefined;
  }
}
