import type { RawIngestedRow } from './csv-import.service.ts';

export class PdfExtractionService {
  async extractCatalogRows(buffer: Buffer, sourceReference: string): Promise<{ text: string; rows: RawIngestedRow[] }> {
    let text = '';
    if (buffer.subarray(0, 4).toString('ascii') === '%PDF') {
      const pdfParseMod = (await import('pdf-parse')) as unknown as { default?: (buf: Buffer) => Promise<{ text: string }> };
      const parser = pdfParseMod.default ?? (pdfParseMod as unknown as (buf: Buffer) => Promise<{ text: string }>);
      const parsed = await parser(buffer);
      text = parsed.text ?? '';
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
    return { text, rows };
  }
}
