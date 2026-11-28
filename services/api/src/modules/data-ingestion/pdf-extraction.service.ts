import type { RawIngestedRow } from './csv-import.service.ts';

export class PdfExtractionService {
  /**
   * Uses Gemini Vision OCR when a PDF is scanned (text < 20 chars) or an image is uploaded.
   */
  async ocrWithGemini(buffer: Buffer, mimeType: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return '';
    try {
      const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: 'Extract all product catalog lines as "Product Name - Price" one per line.' },
                  { inlineData: { mimeType, data: buffer.toString('base64') } },
                ],
              },
            ],
          }),
        }
      );
      if (!res.ok) return '';
      const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } catch {
      return '';
    }
  }

  async extractCatalogRows(
    buffer: Buffer,
    sourceReference: string,
    mimeType = 'application/pdf'
  ): Promise<{ text: string; rows: RawIngestedRow[]; ocrUsed: boolean }> {
    let text = '';
    let ocrUsed = false;

    if (mimeType.startsWith('image/')) {
      text = await this.ocrWithGemini(buffer, mimeType);
      ocrUsed = Boolean(text);
    } else if (buffer.subarray(0, 4).toString('ascii') === '%PDF') {
      const pdfParseMod = (await import('pdf-parse')) as unknown as { default?: (buf: Buffer) => Promise<{ text: string }> };
      const parser = pdfParseMod.default ?? (pdfParseMod as unknown as (buf: Buffer) => Promise<{ text: string }>);
      const parsed = await parser(buffer);
      text = parsed.text ?? '';
      if (text.trim().length < 20) {
        const ocrText = await this.ocrWithGemini(buffer, 'application/pdf');
        if (ocrText) {
          text = ocrText;
          ocrUsed = true;
        }
      }
    } else {
      text = buffer.toString('utf8');
    }

    const rows: RawIngestedRow[] = [];
    const linePattern = /^(.+?)\s*(?:[-|:]\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d+)?))?$/i;
    for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
      const match = line.match(linePattern);
      if (!match || !match[1] || match[1].length < 3) continue;
      rows.push({ rawName: match[1].trim(), price: match[2] ? Number(match[2]) : undefined, sourceReference });
    }
    return { text, rows, ocrUsed };
  }
}
