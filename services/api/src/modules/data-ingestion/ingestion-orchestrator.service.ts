import type { CommerceStore } from '../../db/store.ts';
import type { IngestionJob } from '../../types/domain.ts';
import { AliasGenerationService } from './alias-generation.service.ts';
import { CsvImportService, type RawIngestedRow } from './csv-import.service.ts';
import { DeduplicationService } from './deduplication.service.ts';
import { EmbeddingGenerationService } from './embedding-generation.service.ts';
import { ExcelImportService } from './excel-import.service.ts';
import { IngestionValidationService } from './ingestion-validation.service.ts';
import { PdfExtractionService } from './pdf-extraction.service.ts';
import { ProductNormalizationService } from './product-normalization.service.ts';

export interface IngestionSummary {
  job: IngestionJob;
  syncedCount: number;
  queuedForReviewCount: number;
  failedCount: number;
}

export class IngestionOrchestratorService {
  private readonly csvImporter = new CsvImportService();
  private readonly excelImporter = new ExcelImportService();
  private readonly pdfExtractor = new PdfExtractionService();
  private readonly normalizer = new ProductNormalizationService();
  private readonly deduplicator = new DeduplicationService();
  private readonly validator = new IngestionValidationService();
  private readonly aliasGen: AliasGenerationService;
  private readonly embedder: EmbeddingGenerationService;

  constructor(embedder = new EmbeddingGenerationService()) {
    this.embedder = embedder;
    this.aliasGen = new AliasGenerationService(embedder);
  }

  async ingestCsv(store: CommerceStore, csvContent: string, sourceReference: string): Promise<IngestionSummary> {
    return this.processRows(store, 'csv', sourceReference, this.csvImporter.parseCsv(csvContent, sourceReference));
  }

  async ingestExcel(store: CommerceStore, buffer: Buffer, sourceReference: string): Promise<IngestionSummary> {
    return this.processRows(store, 'excel', sourceReference, this.excelImporter.parseExcelBuffer(buffer, sourceReference));
  }

  async ingestPdf(store: CommerceStore, buffer: Buffer, sourceReference: string): Promise<IngestionSummary> {
    const { rows } = await this.pdfExtractor.extractCatalogRows(buffer, sourceReference);
    return this.processRows(store, 'pdf', sourceReference, rows);
  }

  async processRows(store: CommerceStore, sourceType: IngestionJob['sourceType'], sourceReference: string, rows: RawIngestedRow[]): Promise<IngestionSummary> {
    const now = new Date().toISOString();
    const job: IngestionJob = {
      id: `job-${Date.now()}`, sourceType, sourceReference, status: 'processing',
      totalRecords: rows.length, processedRecords: 0, failedRecords: 0, errorDetails: [], startedAt: now, completedAt: null,
    };
    store.ingestionJobs.unshift(job);

    let syncedCount = 0;
    let queuedForReviewCount = 0;

    for (const row of rows) {
      const normalized = this.normalizer.normalize(row);
      const dedup = this.deduplicator.findMatch(store, normalized);
      const validation = this.validator.validate(normalized, dedup.matchType);

      if (!validation.valid) {
        job.failedRecords++;
        job.errorDetails.push(`${row.rawName}: ${validation.errors.join(', ')}`);
        continue;
      }

      if (validation.requiresHumanReview || !dedup.matchedVariant) {
        store.reviewQueue.unshift({
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ingestionJobId: job.id, rawName: normalized.rawName, normalizedName: normalized.normalizedName,
          suggestedProductId: dedup.matchedVariant?.productId ?? null, suggestedVariantId: dedup.matchedVariant?.id ?? null,
          suggestedLabel: dedup.matchedVariant ? `${dedup.matchedVariant.variantName} (${dedup.matchedVariant.packageSize}${dedup.matchedVariant.unit})` : `${normalized.brand ?? ''} ${normalized.canonicalProductHint}`.trim(),
          confidence: normalized.confidence, status: 'pending', brand: normalized.brand ?? undefined,
          packageSize: normalized.packageSize ?? undefined, unit: normalized.unit ?? undefined,
          price: normalized.price ?? undefined, shopId: normalized.shopId, createdAt: now,
        });
        queuedForReviewCount++;
        job.processedRecords++;
        continue;
      }

      const variant = dedup.matchedVariant;
      const existingInv = store.inventory.find((i) => i.shopId === normalized.shopId && i.variantId === variant.id);
      if (existingInv && existingInv.verificationStatus === 'verified' && normalized.confidence < 0.9) {
        queuedForReviewCount++;
        job.processedRecords++;
        continue;
      }

      if (existingInv) {
        existingInv.inStock = normalized.inStock;
        existingInv.updatedAt = now;
        existingInv.verificationMethod = `${sourceType}_import`;
      } else {
        store.inventory.push({
          id: `inv-${normalized.shopId}-${variant.id}`, shopId: normalized.shopId, variantId: variant.id,
          inStock: normalized.inStock, stockQuantity: null, sourceId: sourceReference,
          verificationStatus: 'unverified', verificationMethod: `${sourceType}_import`,
          confidence: normalized.confidence, lastVerifiedAt: null, updatedAt: now,
        });
      }

      if (normalized.price !== null) {
        const existingPrice = store.prices.find((p) => p.shopId === normalized.shopId && p.variantId === variant.id);
        if (existingPrice) {
          if (existingPrice.verificationStatus !== 'verified' || normalized.confidence >= 0.9) {
            existingPrice.price = normalized.price;
            existingPrice.updatedAt = now;
          }
        } else {
          store.prices.push({
            id: `prc-${normalized.shopId}-${variant.id}`, shopId: normalized.shopId, variantId: variant.id,
            price: normalized.price, currency: 'INR', sourceId: sourceReference,
            verificationStatus: 'unverified', verificationMethod: `${sourceType}_import`,
            confidence: normalized.confidence, updatedAt: now,
          });
        }
      }

      for (const al of this.aliasGen.generateAliases(variant.productId, normalized.canonicalProductHint, normalized.rawName, variant.brandId)) {
        if (!store.aliases.some((existing) => existing.normalizedAlias === al.normalizedAlias && existing.productId === al.productId)) {
          store.aliases.push(al);
          this.embedder.recordEmbeddingJob('product_alias', al.id, 'completed');
        }
      }

      syncedCount++;
      job.processedRecords++;
    }

    job.status = queuedForReviewCount > 0 ? 'awaiting_review' : 'completed';
    job.completedAt = new Date().toISOString();
    return { job, syncedCount, queuedForReviewCount, failedCount: job.failedRecords };
  }
}
