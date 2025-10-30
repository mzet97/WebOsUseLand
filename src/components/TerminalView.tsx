import React from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

export type TerminalViewProps = {
  onReady?: (term: Terminal) => void;
};

export default function TerminalView({ onReady }: TerminalViewProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const termRef = React.useRef<Terminal | null>(null);
  const fitRef = React.useRef<FitAddon | null>(null);

  React.useEffect(() => {
    if (!ref.current) return;
    const term = new Terminal({ convertEol: true, theme: { background: '#0b0d11' } });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(ref.current);
    // Adia o ajuste para o próximo frame, evitando erro de dimensões indefinidas
    requestAnimationFrame(() => {
      try {
        fit.fit();
      } catch (err) {
        console.debug('xterm fit inicial falhou', err);
      }
    });
    termRef.current = term;
    fitRef.current = fit;
    onReady?.(term);
    const onResize = () => {
      try {
        fit.fit();
      } catch (err) {
        console.debug('xterm fit após resize falhou', err);
      }
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      fit.dispose();
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, [onReady]);

  return <div className="terminal" style={{ height: '100%' }} ref={ref} />;
}
