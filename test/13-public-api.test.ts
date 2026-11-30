import { beforeEach, describe, expect, test } from 'vitest';

import { Wire, WireDataListenersExecutionMode } from '../src/index';

const DUPLICATE_LOOKUP_SIGNAL = 'duplicate_lookup';
const ERRORS_STRING_SIGNAL = 'errors_string_signal';

describe('13. Public API surface', () => {
  beforeEach(async () => {
    await Wire.purge(true);
  });

  test('13.1 Execution mode is exported from the package barrel', () => {
    expect(WireDataListenersExecutionMode.SEQUENTIAL).toBe(0);
    expect(WireDataListenersExecutionMode.PARALLEL).toBe(1);
  });

  test('13.2 get({wireId}) returns the matching wire', () => {
    const scope = {};
    const wire = Wire.add(scope, 'get_wire_id', () => {});

    expect(Wire.get({ wireId: wire.id })).toEqual([wire]);
  });

  test('13.3 Combining criteria accumulates duplicates', () => {
    const scope = {};
    Wire.add(scope, DUPLICATE_LOOKUP_SIGNAL, () => {});

    expect(Wire.get({ signal: DUPLICATE_LOOKUP_SIGNAL, scope })).toHaveLength(2);
  });

  test('13.4 errorsString lists every reported error', async () => {
    Wire.add({}, ERRORS_STRING_SIGNAL, () => Promise.reject(new Error('first')));
    Wire.add({}, ERRORS_STRING_SIGNAL, () => Promise.reject(new Error('second')));

    const results = await Wire.send(ERRORS_STRING_SIGNAL);

    expect(results.errors).toHaveLength(2);
    expect(results.errorsString).toContain('first');
    expect(results.errorsString).toContain('second');
  });
});
