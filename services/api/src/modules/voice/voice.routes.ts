import { Router } from 'express';
import type { CommerceStore } from '../../db/store.ts';
import { RagPipelineService } from '../retrieval/rag-pipeline.service.ts';
import { mapAppLangToSarvam, SarvamVoiceService } from './sarvam.service.ts';

export function createVoiceRouter(
  store: CommerceStore,
  sarvam = new SarvamVoiceService(),
  ragPipeline = new RagPipelineService()
): Router {
  const router = Router();

  router.get('/status', (_req, res) => {
    res.json({
      sarvamConfigured: sarvam.isConfigured(),
      sttModel: 'saarika:v2.5',
      ttsModel: 'bulbul:v2',
    });
  });

  router.post('/stt', async (req, res) => {
    try {
      const { audioBase64, mimeType, language } = req.body ?? {};
      if (!audioBase64) return res.status(400).json({ error: 'audioBase64 is required' });
      const result = await sarvam.speechToText({
        audioBase64,
        mimeType,
        languageCode: mapAppLangToSarvam(language),
      });
      res.json(result);
    } catch (err) {
      res.status(sarvam.isConfigured() ? 500 : 503).json({ error: (err as Error).message });
    }
  });

  router.post('/tts', async (req, res) => {
    try {
      const text = String(req.body?.text ?? '').trim();
      if (!text) return res.status(400).json({ error: 'text is required' });
      const tts = await sarvam.textToSpeech({
        text,
        languageCode: mapAppLangToSarvam(req.body?.language),
        speaker: req.body?.speaker,
      });
      res.json(tts);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  /**
   * Full Sarvam Voice-to-Action Pipeline:
   * Audio (via Sarvam STT) or Transcript -> Structured Query -> Hybrid RAG -> Personalized TTS Reply
   */
  router.post('/sarvam', async (req, res) => {
    try {
      const { audioBase64, mimeType, transcript: rawTranscript, language, userName, speakReply, lat, lng } = req.body ?? {};
      const sarvamLang = mapAppLangToSarvam(language);
      const userLocation =
        typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
          ? { lat, lng }
          : undefined;

      let transcript = String(rawTranscript ?? '').trim();
      let sttProvider: 'sarvam-stt' | 'client-transcript' = 'client-transcript';

      if (!transcript && audioBase64) {
        if (!sarvam.isConfigured()) {
          return res.status(503).json({
            error: 'SARVAM_API_KEY is not configured for raw audio STT. Send transcript or configure SARVAM_API_KEY.',
          });
        }
        const stt = await sarvam.speechToText({ audioBase64, mimeType, languageCode: sarvamLang });
        transcript = stt.transcript;
        sttProvider = 'sarvam-stt';
      }

      if (!transcript) {
        return res.status(400).json({ error: 'Either transcript or audioBase64 is required' });
      }

      const rag = await ragPipeline.run(store, transcript, undefined, userLocation);
      const personalizedAnswer = sarvam.personalizeAnswer(rag.answer, userName, language);

      const tts =
        speakReply !== false
          ? await sarvam.textToSpeech({ text: personalizedAnswer, languageCode: sarvamLang })
          : { audioBase64: null, provider: 'browser-tts' as const, languageCode: sarvamLang };

      res.json({
        ...rag,
        answer: personalizedAnswer,
        transcript,
        sttProvider,
        tts,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
