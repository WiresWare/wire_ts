import { expect, test, describe, vi, beforeEach } from 'vitest';
import Wire from '../src/wire';
import { WireDataListenersExecutionMode } from '../src/types';
import { IWireMiddleware } from '../src/interfaces';

const TEST_ERROR_MESSAGE = 'Test Error';
const FIRST_ERROR_MESSAGE = 'first error';
const SECOND_ERROR_MESSAGE = 'second error';
const SEQUENTIAL_ERROR_KEY = 'sequential_error_middleware_test';
const PARALLEL_ERROR_KEY = 'parallel_error_middleware_test';

describe('10. Robust Error Handling', () => {
  beforeEach(async () => {
    // Purge Wire to ensure a clean state for each test, including middleware.
    await Wire.purge(true);
  });

  test('10.1 All listeners should execute in SEQUENTIAL mode even if one fails', async () => {
    const wd = Wire.data('sequential_error_test');

    const secondListenerPromise = new Promise<boolean>(resolve => {
      wd.subscribe(() => Promise.reject(new Error(TEST_ERROR_MESSAGE)));

      wd.subscribe(() => {
        resolve(true); // Signal that the second listener was executed
      });
    });

    wd.value = 'test';

    const executed = await secondListenerPromise;
    expect(executed).toBe(true);
  });

  test('10.2 Error should be reported to middleware in SEQUENTIAL mode', async () => {
    const error = new Error(TEST_ERROR_MESSAGE);

    const errorReportedPromise = new Promise<void>(resolve => {
      const testMiddleware: IWireMiddleware = {
        onAdd: vi.fn(),
        onData: vi.fn(),
        onRemove: vi.fn(),
        onSend: vi.fn(),
        onDataError: (err, key, value) => {
          expect(err).toEqual(error);
          expect(key).toEqual(SEQUENTIAL_ERROR_KEY);
          expect(value).toEqual('test');
          resolve(); // Signal that the error was reported
        },
      };
      Wire.middleware(testMiddleware);
    });

    const wd = Wire.data(SEQUENTIAL_ERROR_KEY);
    wd.subscribe(() => Promise.reject(error));

    wd.value = 'test';

    // Await the promise that resolves in the middleware
    await errorReportedPromise;
  });

  test('10.3 Each rejection is reported in PARALLEL mode', async () => {
    const errors: Error[] = [];
    Wire.middleware({
      onAdd: vi.fn(),
      onData: vi.fn(),
      onRemove: vi.fn(),
      onSend: vi.fn(),
      onDataError: (error) => {
        errors.push(error);
      },
    });

    const wd = Wire.data(PARALLEL_ERROR_KEY);
    wd.listenersExecutionMode = WireDataListenersExecutionMode.PARALLEL;
    wd.subscribe(() => Promise.reject(new Error(FIRST_ERROR_MESSAGE)));
    wd.subscribe(() => Promise.reject(new Error(SECOND_ERROR_MESSAGE)));
    wd.subscribe(() => Promise.resolve());

    wd.value = 'test';
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(errors.map((error) => error.message)).toEqual([FIRST_ERROR_MESSAGE, SECOND_ERROR_MESSAGE]);
  });

  test('10.4 Error should be reported to middleware in PARALLEL mode', async () => {
    const error = new Error(TEST_ERROR_MESSAGE);

    const errorReportedPromise = new Promise<void>(resolve => {
      const testMiddleware: IWireMiddleware = {
        onAdd: vi.fn(),
        onData: vi.fn(),
        onRemove: vi.fn(),
        onSend: vi.fn(),
        onDataError: (err, key, value) => {
          expect(err).toEqual(error);
          expect(key).toEqual(PARALLEL_ERROR_KEY);
          expect(value).toEqual('test');
          resolve(); // Signal that the error was reported
        },
      };
      Wire.middleware(testMiddleware);
    });

    const wd = Wire.data(PARALLEL_ERROR_KEY);
    wd.listenersExecutionMode = WireDataListenersExecutionMode.PARALLEL;
    wd.subscribe(() => {
      return Promise.reject(error);
    });

    wd.value = 'test';

    // Await the promise that resolves in the middleware
    await errorReportedPromise;
  });
});
