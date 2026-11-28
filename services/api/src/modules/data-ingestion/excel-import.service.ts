import * as XLSX from 'xlsx';
import type { RawIngestedRow } from './csv-import.service.ts';

export class ExcelImportService {
  parseExcelBuffer(buffer: Buffer, sourceReference: string): RawIngestedRow[] {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) return [];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], { defval: '' });
    return rows.map((row) => ({
      rawName: String(row.product_name ?? row.name ?? row.item ?? '').trim(),
      brand: row.brand ? String(row.brand).trim() : undefined,
      packageSize: row.package_size !== undefined ? String(row.package_size) : undefined,
      unit: row.unit ? String(row.unit).trim() : undefined,
      price: row.price !== undefined ? String(row.price) : undefined,
      inStock: row.in_stock !== undefined ? String(row.in_stock) : true,
      shopId: row.shop_id ? String(row.shop_id).trim() : undefined,
      barcode: row.barcode ? String(row.barcode).trim() : undefined,
      category: row.category ? String(row.category).trim() : undefined,
      sourceReference,
    }));
  }
}
