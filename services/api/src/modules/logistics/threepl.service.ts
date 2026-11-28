import type { DeliveryAssignment } from '../../types/domain.ts';

export type ThreePlProvider = 'porter' | 'shadowfax' | 'dunzo';

export interface ThreePlDispatchResult {
  provider: ThreePlProvider;
  mode: 'live_api' | 'sandbox';
  externalOrderId: string;
  trackingUrl: string;
}

export class ThreePlService {
  private getApiKey(provider: ThreePlProvider): string {
    if (provider === 'porter') return process.env.PORTER_API_KEY?.trim() || '';
    if (provider === 'shadowfax') return process.env.SHADOWFAX_API_KEY?.trim() || '';
    return process.env.DUNZO_API_KEY?.trim() || '';
  }

  private getEndpoint(provider: ThreePlProvider): string {
    if (provider === 'porter') return process.env.PORTER_API_URL || 'https://pfe-apigw-uat.porter.in/v1/orders/create';
    if (provider === 'shadowfax') return process.env.SHADOWFAX_API_URL || 'https://api.shadowfax.in/api/v3/clients/orders/';
    return process.env.DUNZO_API_URL || 'https://apis-staging.dunzo.in/api/v2/tasks';
  }

  isConfigured(provider: ThreePlProvider): boolean {
    return Boolean(this.getApiKey(provider));
  }

  async dispatch(provider: ThreePlProvider, job: DeliveryAssignment): Promise<ThreePlDispatchResult> {
    const apiKey = this.getApiKey(provider);
    if (!apiKey) {
      return {
        provider,
        mode: 'sandbox',
        externalOrderId: `${provider.toUpperCase()}-${job.assignmentCode}`,
        trackingUrl: `https://track.${provider}.in/${job.assignmentCode}`,
      };
    }

    const payload = {
      request_id: job.assignmentCode,
      pickup_details: { address: job.pickupAddress },
      drop_details: { address: job.dropoffAddress },
      payout_inr: job.payoutInr,
    };

    const res = await fetch(this.getEndpoint(provider), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`${provider} dispatch failed (${res.status})`);
    }

    const data = (await res.json()) as { order_id?: string; task_id?: string; tracking_url?: string };
    const extId = data.order_id || data.task_id || `${provider.toUpperCase()}-${job.assignmentCode}`;
    return {
      provider,
      mode: 'live_api',
      externalOrderId: extId,
      trackingUrl: data.tracking_url || `https://track.${provider}.in/${extId}`,
    };
  }

  verifyWebhookSecret(headerSecret?: string): boolean {
    const expected = process.env.THREEPL_WEBHOOK_SECRET?.trim();
    if (!expected) return true;
    return headerSecret === expected;
  }
}
