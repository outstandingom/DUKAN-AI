export type SarvamLanguageCode =
  | 'hi-IN'
  | 'en-IN'
  | 'mr-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'gu-IN'
  | 'unknown';

const APP_TO_SARVAM_LANG: Record<string, SarvamLanguageCode> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
};

export function mapAppLangToSarvam(lang?: string): SarvamLanguageCode {
  if (!lang) return 'hi-IN';
  return APP_TO_SARVAM_LANG[lang] ?? 'hi-IN';
}

export class SarvamVoiceService {
  private readonly baseUrl = 'https://api.sarvam.ai';

  isConfigured(): boolean {
    return Boolean(process.env.SARVAM_API_KEY?.trim());
  }

  /**
   * Speech-to-Text via Sarvam AI (saarika:v2.5) for Hindi, English, Hinglish, and regional Indian languages.
   */
  async speechToText(input: {
    audioBase64: string;
    mimeType?: string;
    languageCode?: SarvamLanguageCode;
  }): Promise<{ transcript: string; languageCode: string; provider: 'sarvam-stt' }> {
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('SARVAM_API_KEY is not configured');
    }

    const audioBuffer = Buffer.from(input.audioBase64, 'base64');
    const ext = input.mimeType?.includes('wav') ? 'wav' : input.mimeType?.includes('ogg') ? 'ogg' : 'webm';
    const form = new FormData();
    form.append('file', new Blob([audioBuffer], { type: input.mimeType || 'audio/webm' }), `speech.${ext}`);
    form.append('model', 'saarika:v2.5');
    form.append('language_code', input.languageCode || 'unknown');

    const res = await fetch(`${this.baseUrl}/speech-to-text`, {
      method: 'POST',
      headers: { 'api-subscription-key': apiKey },
      body: form,
    });

    const data = (await res.json()) as { transcript?: string; language_code?: string; error?: { message?: string } };
    if (!res.ok) {
      throw new Error(data.error?.message || `Sarvam STT failed (${res.status})`);
    }

    return {
      transcript: data.transcript?.trim() || '',
      languageCode: data.language_code || input.languageCode || 'hi-IN',
      provider: 'sarvam-stt',
    };
  }

  /**
   * Text-to-Speech via Sarvam AI (bulbul:v2) for natural Indian-accented voice responses.
   */
  async textToSpeech(input: {
    text: string;
    languageCode?: SarvamLanguageCode;
    speaker?: string;
  }): Promise<{ audioBase64: string | null; provider: 'sarvam-bulbul-v2' | 'browser-tts'; languageCode: string }> {
    const lang = input.languageCode && input.languageCode !== 'unknown' ? input.languageCode : 'hi-IN';
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    if (!apiKey) {
      return { audioBase64: null, provider: 'browser-tts', languageCode: lang };
    }

    const res = await fetch(`${this.baseUrl}/text-to-speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': apiKey,
      },
      body: JSON.stringify({
        inputs: [input.text.slice(0, 490)],
        target_language_code: lang,
        speaker: input.speaker || 'anushka',
        model: 'bulbul:v2',
        enable_preprocessing: true,
      }),
    });

    if (!res.ok) {
      return { audioBase64: null, provider: 'browser-tts', languageCode: lang };
    }

    const data = (await res.json()) as { audios?: string[] };
    return {
      audioBase64: data.audios?.[0] ?? null,
      provider: data.audios?.[0] ? 'sarvam-bulbul-v2' : 'browser-tts',
      languageCode: lang,
    };
  }

  /**
   * Formats a personalized voice response for the customer based on their name & preferred language.
   */
  personalizeAnswer(answer: string, userName?: string, appLang?: string): string {
    const greeting = userName ? `${userName.split(' ')[0]}, ` : '';
    if (appLang === 'hi') {
      return `${greeting}${answer}`;
    }
    return `${greeting}${answer}`;
  }
}
