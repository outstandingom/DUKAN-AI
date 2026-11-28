import type {
  B2BProcurementRequest,
  CallVerificationResult,
  DeliveryAssignment,
  OrderRecord,
  ServiceBooking,
} from '../types/domain.ts';
import { getSupabaseAdminClient } from './supabase.ts';

/**
 * Write-through & pgvector RPC repository for Supabase PostgreSQL.
 * Operates when SUPABASE_SERVICE_ROLE_KEY is configured; safely no-ops otherwise.
 */
export class SupabaseRepository {
  isEnabled(): boolean {
    return Boolean(getSupabaseAdminClient());
  }

  async hybridSearchProductsRpc(params: {
    queryText: string;
    queryEmbedding: number[];
    filterBrand?: string;
    filterSize?: number;
    filterUnit?: string;
    filterShopId?: string;
    matchCount?: number;
  }) {
    const sb = getSupabaseAdminClient();
    if (!sb) return null;

    const { data, error } = await sb.rpc('hybrid_search_products', {
      query_text: params.queryText,
      query_embedding: params.queryEmbedding,
      filter_brand: params.filterBrand ?? null,
      filter_size: params.filterSize ?? null,
      filter_unit: params.filterUnit ?? null,
      filter_shop_id: params.filterShopId ?? null,
      match_count: params.matchCount ?? 10,
    });
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data;
  }

  async hybridSearchKnowledgeRpc(params: {
    queryText: string;
    queryEmbedding: number[];
    filterShopId?: string;
    filterDocType?: string;
    matchCount?: number;
  }) {
    const sb = getSupabaseAdminClient();
    if (!sb) return null;

    const { data, error } = await sb.rpc('hybrid_search_knowledge', {
      query_text: params.queryText,
      query_embedding: params.queryEmbedding,
      filter_shop_id: params.filterShopId ?? null,
      filter_doc_type: params.filterDocType ?? null,
      match_count: params.matchCount ?? 5,
    });
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data;
  }

  async persistOrder(order: OrderRecord): Promise<void> {
    const sb = getSupabaseAdminClient();
    if (!sb) return;
    await sb.from('orders').upsert(
      {
        order_code: order.orderCode,
        customer_id: order.customerId,
        shop_id: order.shopId,
        status: order.status === 'accepted' ? 'confirmed' : order.status,
        total_amount: order.totalAmount,
      },
      { onConflict: 'order_code' }
    );
  }

  async persistProcurement(req: B2BProcurementRequest): Promise<void> {
    const sb = getSupabaseAdminClient();
    if (!sb) return;
    await sb.from('b2b_procurement_requests').upsert(
      {
        request_code: req.requestCode,
        buyer_business_id: req.buyerBusinessId,
        supplier_business_id: req.supplierBusinessId,
        status: req.status,
        total_amount: req.totalAmount,
      },
      { onConflict: 'request_code' }
    );
  }

  async persistServiceBooking(booking: ServiceBooking): Promise<void> {
    const sb = getSupabaseAdminClient();
    if (!sb) return;
    await sb.from('service_bookings').upsert(
      {
        booking_code: booking.bookingCode,
        customer_id: booking.customerId,
        service_offering_id: booking.serviceId,
        provider_business_id: booking.providerBusinessId,
        scheduled_slot: booking.scheduledSlot,
        address: booking.address,
        estimated_fee: booking.estimatedFee,
        status: booking.status,
      },
      { onConflict: 'booking_code' }
    );
  }

  async persistDeliveryAssignment(job: DeliveryAssignment): Promise<void> {
    const sb = getSupabaseAdminClient();
    if (!sb) return;
    await sb.from('delivery_assignments').upsert(
      {
        assignment_code: job.assignmentCode,
        source_type: job.sourceType,
        source_id: job.sourceId,
        courier_partner_id: job.courierPartnerId,
        pickup_address: job.pickupAddress,
        dropoff_address: job.dropoffAddress,
        payout_inr: job.payoutInr,
        status: job.status,
        pod_otp: job.podOtp,
        delivered_at: job.deliveredAt ?? null,
      },
      { onConflict: 'assignment_code' }
    );
  }

  async persistCallVerification(call: CallVerificationResult): Promise<void> {
    const sb = getSupabaseAdminClient();
    if (!sb) return;
    await sb.from('call_verification_results').insert({
      shop_id: call.shopId,
      product_id: call.productId,
      variant_id: call.variantId,
      call_provider: call.callProvider,
      transcript_reference: call.transcriptReference,
      extracted_in_stock: call.extractedInStock,
      extracted_price: call.extractedPrice,
      extracted_quantity: call.extractedQuantity,
      extracted_alternatives: call.extractedAlternatives,
      verification_status: call.verificationStatus,
      confidence: call.confidence,
      verified_at: call.verifiedAt,
    });
  }
}
