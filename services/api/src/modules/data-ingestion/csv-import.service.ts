import { parse } from 'csv-parse/sync';

export interface RawIngestedRow {
  rawName: string;
  brand?: string;
  packageSize?: string | number;
  unit?: string;
  price?: string | number;
  inStock?: string | boolean;
  shopId?: string;
  barcode?: string;
  category?: string;
  sourceReference: string;
}

export class CsvImportService {
  parseCsv(csvContent: string, sourceReference: string): RawIngestedRow[] {
    const records = parse(csvContent, { columns: true, skip_empty_lines: true, trim: true }) as Array<Record<string, string>>;
    return records.map((row) => ({
      rawName: row.product_name || row.name || row.item || row.title || '',
      brand: row.brand || undefined,
      packageSize: row.package_size || row.size || row.qty || undefined,
      unit: row.unit || undefined,
      price: row.price || row.mrp || undefined,
      inStock: row.in_stock ?? row.stock ?? true,
      shopId: row.shop_id || undefined,
      barcode: row.barcode || undefined,
      category: row.category || undefined,
      sourceReference,
    }));
  }
}
