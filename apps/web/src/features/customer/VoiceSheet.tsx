import { useEffect, useRef, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';

interface VoiceSheetProps {
  open: boolean;
  hindi: boolean;
  onClose: () => void;
  onProcessVoice: (phrase: string) => Promise<void>;
}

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

const QUICK_VOICE_CHIPS = [
  { label: 'Lowest price 5kg sugar', icon: 'payments' },
  { label: 'Buy 5kg sugar from Gupta Kirana', icon: 'shopping_cart' },
  { label: 'Show wholesale suppliers', icon: 'warehouse' },
  { label: 'Show nearby shops near me', icon: 'storefront' },
  { label: "What are today's shop sales?", icon: 'analytics' },
  { label: 'Electrician near me', icon: 'handyman' },
];

export function VoiceSheet({ open, hindi, onClose, onProcessVoice }: VoiceSheetProps) {
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const finalHeardRef = useRef('');

  function detectIntentLabel(text: string): string {
    const lower = text.toLowerCase();
    if (lower.includes('supplier') || lower.includes('wholesale') || lower.includes('bulk') || lower.includes('mandi') || lower.includes('थोक')) {
      return '🏢 Searching Wholesale Mandi Suppliers for bulk rates & MOQs...';
    }
    if (lower.includes('lowest') || lower.includes('cheapest') || lower.includes('sasta') || lower.includes('best deal') || lower.includes('कम दाम')) {
      return '💰 Comparing nearby shops to find lowest cost & best verified deal...';
    }
    if (lower.includes('buy') || lower.includes('from') || lower.includes('cart') || lower.includes('chahiye') || lower.includes('खरीदना')) {
      return '🛒 Matching verified shop stock & auto-adding to your cart...';
    }
    if (lower.includes('sales') || lower.includes('staff') || lower.includes('report') || lower.includes('inventory')) {
      return '📊 Querying shopkeeper analytics & inventory reports...';
    }
    if (lower.includes('electrician') || lower.includes('plumber') || lower.includes('repair') || lower.includes('service')) {
      return '🔧 Locating verified home service technicians near you...';
    }
    return '🔍 Searching nearby Kirana shops & verified product catalog...';
  }

  function startMic() {
    setMicError(null);
    finalHeardRef.current = '';
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const SpeechApi = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechApi) {
      setMicError('Browser mic API unavailable here — type or tap a command below.');
      return;
    }

    try {
      if (recRef.current) {
        try { recRef.current.stop(); } catch {}
      }
      const rec = new SpeechApi();
      rec.lang = hindi ? 'hi-IN' : 'en-IN';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      recRef.current = rec;
      setListening(true);
      setLiveStatus('🎙️ Listening live... speak now in Hindi or English');

      rec.onresult = (ev) => {
        const text = Array.from({ length: ev.results.length })
          .map((_, i) => ev.results[i][0]?.transcript ?? '')
          .join(' ')
          .trim();
        finalHeardRef.current = text;
        setTranscript(text);
        if (text) {
          setLiveStatus(detectIntentLabel(text));
        }
      };
      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setMicError('Microphone permission blocked. Please allow mic in browser settings, or tap a command below.');
        } else if (ev.error === 'network') {
          setMicError('Voice service offline. Tap any command chip below.');
        } else if (ev.error === 'no-speech') {
          setMicError('No speech heard. Speak clearly or tap a chip below.');
        } else {
          setMicError(`Mic notice (${ev.error}). Tap a command below.`);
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
    } catch (e) {
      setListening(false);
      setMicError('Could not start recording automatically. Tap mic orb or enter text below.');
    }
  }

  // Auto-start recording immediately when open becomes true!
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        startMic();
      }, 150);
      return () => clearTimeout(timer);
    } else {
      if (recRef.current) {
        try { recRef.current.stop(); } catch {}
      }
      setListening(false);
      setTranscript('');
      setMicError(null);
      setLiveStatus(null);
    }
  }, [open]);

  async function submitPhrase(phrase: string) {
    const clean = phrase.trim();
    if (!clean) return;
    setMicError(null);
    setProcessing(true);
    setLiveStatus(detectIntentLabel(clean));
    try {
      await onProcessVoice(clean);
      setLiveStatus('✅ Executed successfully!');
      setTimeout(() => {
        setTranscript('');
        setLiveStatus(null);
        onClose();
      }, 600);
    } catch (err) {
      setMicError((err as Error).message || 'Could not reach AI backend. Please try again.');
      setLiveStatus(null);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Sarvam AI Voice Assistant">
      <div className="voice-stage" style={{ padding: '16px 8px' }}>
        <button
          className="mic-orb"
          style={{
            border: 'none',
            cursor: 'pointer',
            transform: listening ? 'scale(1.08)' : 'scale(1)',
            boxShadow: listening ? '0 0 0 10px rgba(22, 163, 74, 0.2), 0 0 0 20px rgba(22, 163, 74, 0.1)' : undefined,
            transition: 'all 0.25s ease',
          }}
          onClick={listening ? () => recRef.current?.stop() : startMic}
          aria-label="Toggle microphone"
        >
          <span className="material-symbols-rounded" style={{ fontSize: 32 }}>
            {listening ? 'graphic_eq' : 'mic'}
          </span>
        </button>

        <div className="title" style={{ marginTop: 8, fontSize: '0.98rem' }}>
          {processing
            ? 'Analyzing & Executing on Backend...'
            : listening
              ? (transcript ? `"${transcript}"` : 'Listening live... speak now')
              : transcript
                ? `"${transcript}"`
                : (hindi ? 'बोलिए... माइक चालू है' : 'Auto-listening active... speak now')}
        </div>

        {/* Live contextual status badge */}
        {liveStatus && (
          <div style={{
            fontSize: '0.78rem',
            color: '#15803D',
            background: '#DCFCE7',
            border: '1px solid #86EFAC',
            padding: '6px 12px',
            borderRadius: 99,
            marginTop: 6,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}>
            {liveStatus}
          </div>
        )}

        {micError && (
          <div style={{ marginTop: 6 }}>
            <Badge tone="warn">{micError}</Badge>
          </div>
        )}
      </div>

      <div className="search-bar" style={{ marginTop: 4 }}>
        <span className="material-symbols-rounded">record_voice_over</span>
        <input
          className="search-input"
          value={transcript}
          placeholder='Speak or type (e.g. "Lowest price 5kg sugar")'
          onChange={(e) => {
            setTranscript(e.target.value);
            if (e.target.value) setLiveStatus(detectIntentLabel(e.target.value));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submitPhrase(transcript);
          }}
        />
        <Button variant="primary" style={{ width: 'auto', height: 34 }} onClick={() => void submitPhrase(transcript)} disabled={processing}>
          {processing ? 'Running…' : 'Ask AI'}
        </Button>
      </div>

      {/* 1-Tap Quick Voice Command Chips */}
      <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600, marginBottom: 6 }}>
          ⚡ Or tap a quick command to test live:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {QUICK_VOICE_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={processing}
              onClick={() => void submitPhrase(chip.label)}
              style={{
                padding: '5px 9px',
                borderRadius: 99,
                fontSize: '0.74rem',
                border: '1px solid var(--line)',
                background: '#FFFFFF',
                color: '#334155',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              }}
            >
              <span className="material-symbols-rounded" style={{ fontSize: 14, color: 'var(--brand)' }}>
                {chip.icon}
              </span>
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
