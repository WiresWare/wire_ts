import { beforeEach, describe, expect, test } from 'vitest';

import Wire from '../src/wire';

describe('11. Replies race condition', () => {
  beforeEach(async () => {
    await Wire.purge(true);
  });

  test('11.1 Re-sending an exhausted signal inside its handler cannot re-trigger it', async () => {
    const signal = 'race_condition_signal';
    let callCount = 0;

    Wire.add(
      {},
      signal,
      async () => {
        callCount++;
        // The wire has already been unregistered before this handler runs.
        const recursive = await Wire.send(signal);
        expect(recursive.signalHasNoSubscribers).toBe(true);
        expect(callCount).toBe(1);
      },
      1,
    );

    await Wire.send(signal);
    expect(callCount).toBe(1);
    expect(Wire.get({ signal })).toHaveLength(0);

    const second = await Wire.send(signal);
    expect(callCount).toBe(1);
    expect(second.signalHasNoSubscribers).toBe(true);
    expect(second.list).toHaveLength(0);
  });
});
