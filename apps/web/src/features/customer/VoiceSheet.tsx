import { useState } from 'react';
import { BottomSheet } from '../../components/ui/BottomSheet';

interface VoiceSheetProps {
  open: boolean;
  hindi: boolean;
  onClose: () => void;
  onRunCommand: (phrase: string, kind: 'product' | 'service') => void;
}

const VOICE_PRESETS: Array<{ label: string; phrase: string; kind: 'product' | 'service' }> = [
  { label: '"2L Fortune tel"', phrase: 'Mujhe do litre Fortune ka tel chahiye', kind: 'product' },
  { label: '"5kg Atta"', phrase: 'Aashirvaad Atta 5kg', kind: 'product' },
  { label: '"Electrician near me"', phrase: 'electrician', kind: 'service' },
  { label: '"Return policy"', phrase: 'Return policy', kind: 'product' },
];

export function VoiceSheet({ open, hindi, onClose, onRunCommand }: VoiceSheetProps) {
  const [heard, setHeard] = useState('');

  return (
    <BottomSheet open={open} onClose={onClose}>
      <div className="voice-stage">
        <div className="mic-orb">
          <span className="material-symbols-rounded">mic</span>
        </div>
        <div className="title">
          {heard ? `"${heard}"` : hindi ? '"बोलिए, मैं सुन रहा हूँ..."' : '"Listening..."'}
        </div>
      </div>
      <div className="cmd-grid">
        {VOICE_PRESETS.map((p) => (
          <button
            key={p.label}
            className="cmd-btn"
            onClick={() => {
              setHeard(p.phrase);
              setTimeout(() => {
                setHeard('');
                onRunCommand(p.phrase, p.kind);
              }, 350);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
