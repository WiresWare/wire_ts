import { beforeEach, describe, expect, test } from 'vitest';

import Wire from '../src/wire';
import { IWireMiddleware } from '../src/interfaces';
import TestWireMiddleware from './entities/TestWireMiddleware';

class RecordingMiddleware implements IWireMiddleware {
  readonly sentScopes: Array<object | null | undefined> = [];
  readonly resetEvents: Array<[string, any]> = [];

  onAdd(): void {}
  onSend(_signal?: string, _payload?: any, scope?: object | null): void {
    this.sentScopes.push(scope);
  }
  onRemove(): void {}
  onData(): void {}
  onDataError(): void {}
  onReset(key: string, prevValue?: any | null): void {
    this.resetEvents.push([key, prevValue]);
  }
}

describe('12. Remove filters and middleware notifications', () => {
  beforeEach(async () => {
    await Wire.purge(true);
  });

  test('12.1 remove applies signal and scope filters together', async () => {
    const signal = 'remove_scope_signal';
    const scopeA = {};
    const scopeB = {};
    Wire.add(scopeA, signal, () => {});
    Wire.add(scopeB, signal, () => {});

    expect(await Wire.remove({ signal, scope: scopeA })).toBe(true);
    expect(Wire.get({ signal })).toHaveLength(1);
    expect(Wire.get({ signal })[0]?.scope).toBe(scopeB);

    expect(await Wire.remove({ signal, scope: scopeA })).toBe(false);
    expect(Wire.get({ signal })).toHaveLength(1);
  });

  test('12.2 middleware onSend receives the scope', async () => {
    const middleware = new RecordingMiddleware();
    Wire.middleware(middleware);
    const scope = {};
    Wire.add(scope, 'scope_send_signal', () => {});

    await Wire.send('scope_send_signal', 'payload', scope);

    expect(middleware.sentScopes).toContain(scope);
  });

  test('12.3 reset calls onReset when the middleware implements it', async () => {
    const middleware = new RecordingMiddleware();
    Wire.middleware(middleware);
    Wire.data('reset_key', 'value');

    await Wire.data('reset_key').reset();

    expect(middleware.resetEvents).toEqual([['reset_key', 'value']]);
  });

  test('12.4 reset falls back to onData when onReset is absent', async () => {
    const storage: Record<string, any> = {};
    Wire.middleware(new TestWireMiddleware(storage));
    Wire.data('fallback_key', 'value');

    await Wire.data('fallback_key').reset();

    expect(storage).not.toHaveProperty('fallback_key');
  });
});
