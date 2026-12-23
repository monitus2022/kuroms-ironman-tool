import { useEffect, useState } from 'react';
import type { SimulationInputSnapshot } from '../domain/snapshot';

interface CopySimulationInputButtonProps {
  inputSnapshot: SimulationInputSnapshot;
}

export function CopySimulationInputButton({
  inputSnapshot,
}: CopySimulationInputButtonProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 1800);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const copyInputJson = async () => {
    const json = JSON.stringify(inputSnapshot, null, 2);
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(json);
      setCopyState('copied');
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = json;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        setCopyState(copied ? 'copied' : 'failed');
      } catch {
        setCopyState('failed');
      }
    }
  };

  return (
    <button
      type="button"
      className="json-button"
      title="Copy the current calculator inputs as JSON for local testing. Simulation results are not included."
      onClick={() => {
        void copyInputJson();
      }}
    >
      {copyState === 'copied'
        ? 'Copied input JSON'
        : copyState === 'failed'
          ? 'Copy failed'
          : 'Copy input JSON'}
    </button>
  );
}
