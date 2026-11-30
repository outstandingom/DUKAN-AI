import { useRef, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';

interface VoiceSheetProps {
  open: boolean;
  hindi: boolean;
  onClose: () => void;
  onProcessVoice: (phrase: string) => Promise<void>;
}

const VOICE_PRESETS = [
  { label: '"I want 5 kg sugar"', phrase: 'I want 5 kg sugar' },
  { label: '"Today\'s shop sales"', phrase: 'What are my current sales today?' },
  { label: '"Staff attendance"', phrase: 'What is staff attendance today?' },
  { label: '"Overall shop report"', phrase: 'Show overall report of the shop' },
  { label: '"Add product to catalog"', phrase: 'Add new product to catalog' },
  { label: '"Shops near me"', phrase: 'Show nearby shops near me' },
  { label: '"2L Fortune tel"', phrase: 'Mujhe do litre Fortune ka tel chahiye' },
  { label: '"Open my inventory"', phrase: 'Open my inventory' },
  { label: '"Open my cart"', phrase: 'Open my cart' },
  { label: '"Add Fortune oil to cart"', phrase: 'Add 2L Fortune oil to my cart' },
  { label: '"Show my recent orders"', phrase: 'Show my recent orders' },
  { label: '"Electrician near me"', phrase: 'electrician near me' },
];

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceSheet({ open, hindi, onClose, onProcessVoice }: VoiceSheetProps) {
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const finalHeardRef = useRef('');

  function startMic() {
    setMicError(null);
    finalHeardRef.current = '';
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const SpeechApi = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechApi) {
      setMicError('Browser mic API unavailable here — type or tap a voice command below.');
      return;
    }

    const rec = new SpeechApi();
    rec.lang = hindi ? 'hi-IN' : 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recRef.current = rec;
    setListening(true);

    rec.onresult = (ev) => {
      const text = Array.from({ length: ev.results.length })
        .map((_, i) => ev.results[i][0]?.transcript ?? '')
        .join(' ')
        .trim();
      finalHeardRef.current = text;
      setTranscript(text);
    };
    rec.onerror = (ev) => {
      setListening(false);
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setMicError('Microphone permission blocked. Please allow mic access in your browser or type/tap below.');
      } else if (ev.error === 'network') {
        setMicError('Browser voice recognition service offline. Type or tap a preset command below.');
      } else if (ev.error === 'no-speech') {
        setMicError('No speech detected. Please speak clearly into your mic, or type below.');
      } else {
        setMicError(`Mic error (${ev.error}). Type your request or select a preset below.`);
      }
    };
    rec.onend = () => {
      setListening(false);
      const spoken = (finalHeardRef.current || transcript).trim();
      if (spoken) {
        void submitPhrase(spoken);
      }
    };
    rec.start();
  }

  async function submitPhrase(phrase: string) {
    const clean = phrase.trim();
    if (!clean) return;
    setMicError(null);
    setProcessing(true);
    try {
      await onProcessVoice(clean);
      setTranscript('');
    } catch (err) {
      setMicError((err as Error).message || 'Could not reach AI backend. Please try again.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Sarvam AI Voice Assistant">
      <div className="voice-stage">
        <button
          className="mic-orb"
          style={{ border: 'none', cursor: 'pointer', opacity: listening ? 0.85 : 1 }}
          onClick={listening ? () => recRef.current?.stop() : startMic}
          aria-label="Toggle microphone"
        >
          <span className="material-symbols-rounded">{listening ? 'graphic_eq' : 'mic'}</span>
        </button>
        <div className="title">
          {processing
            ? 'Analyzing on Render AI Backend...'
            : listening
              ? 'Listening... tap to stop'
              : transcript
                ? `"${transcript}"`
                : hindi
                  ? 'माइक दबाएं या टाइप करें'
                  : 'Tap mic & speak, or type below'}
        </div>
        {micError && <Badge tone="warn">{micError}</Badge>}
      </div>

      <div className="search-bar">
        <span className="material-symbols-rounded">record_voice_over</span>
        <input
          className="search-input"
          value={transcript}
          placeholder='e.g. "I want 5 kg sugar"'
          onChange={(e) => setTranscript(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submitPhrase(transcript);
          }}
        />
        <Button variant="primary" style={{ width: 'auto', height: 34 }} onClick={() => void submitPhrase(transcript)}>
          Ask AI
        </Button>
      </div>

      <div className="cmd-grid">
        {VOICE_PRESETS.map((p) => (
          <button key={p.label} className="cmd-btn" onClick={() => void submitPhrase(p.phrase)}>
            {p.label}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
