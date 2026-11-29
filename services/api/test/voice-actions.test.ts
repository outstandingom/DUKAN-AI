import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CommerceStore } from '../src/db/store.ts';
import { RagPipelineService } from '../src/modules/retrieval/rag-pipeline.service.ts';

describe('Voice-to-action navigation', () => {
  it('opens retailer inventory from English and Hinglish commands', async () => {
    const rag = new RagPipelineService();
    const store = new CommerceStore();
    for (const phrase of ['Open my inventory', 'Show my stock', 'Meri inventory kholo', 'स्टॉक दिखाओ']) {
      const result = await rag.run(store, phrase);
      assert.equal(result.uiAction.type, 'OPEN_INVENTORY_TAB', phrase);
      assert.equal(result.uiAction.targetRole, 'retailer', phrase);
    }
  });
  it('highlights low-stock inventory when requested', async () => {
    const result = await new RagPipelineService().run(new CommerceStore(), 'Show low stock items');
    assert.equal(result.uiAction.type, 'OPEN_INVENTORY_TAB');
    assert.equal(result.uiAction.filterQuery, 'low-stock');
  });
  it('asks which product to compare when the best-deal request is incomplete', async () => {
    const result = await new RagPipelineService().run(new CommerceStore(), 'Find the best deal for me');
    assert.equal(result.needsClarification, true);
    assert.match(result.answer, /which product/i);
  });
});
