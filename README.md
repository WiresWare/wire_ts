# Wire TypeScript — communication and data-container layers

Wire implements the ["Strings API"](https://medium.com/@vladimir.cores/introduction-of-strings-api-741f080ec63d) idea: a system's components — logical or visual — are described with sets of string keys instead of direct references. Two layers are built from those keys:

- **Communication layer** — string *signals* bound to listeners in a scope. Main methods: `Wire.add`, `Wire.addMany`, `Wire.send`.
- **Data container layer** — a key/value in-memory map of `WireData` observers. Main method: `Wire.data`.

This is the TypeScript implementation. The companion Dart implementation lives in [wire_dart](https://github.com/WiresWare/wire_dart). Both libraries follow the same behavior contract, recorded in [PARITY.md](PARITY.md).

## Diagram steps and terminology

![Schema](https://github.com/WiresWare/wire_dart/raw/master/assets/wire-schema.jpeg)

The examples below follow the numbered steps shown in the diagram above. A component's **Data API** is the set of keys it consumes; its **Signals API** is the set of keys it produces or reacts to.

## Contents

- [Diagram steps and terminology](#diagram-steps-and-terminology)
- [Installation](#installation)
- [Usage](#usage)
- [UML / design](#uml--design)
- [Wire API](#wire-api)
- [Utilities](#utilities)
- [API behavior and caveats](#api-behavior-and-caveats)
- [Error codes](#error-codes)
- [Development status](#development-status)
- [Examples](#examples)
- [License](#license)

## Installation

```bash
npm i -D wire-ts
# or
yarn add -D wire-ts
```

Import from the package root:

```typescript
import { Wire, WireDataListenersExecutionMode } from 'wire-ts';
```

## Usage

Steps from the diagram's description above. This is the counter web application in `examples/counter`.

#### Steps: 1, 4, 6 — "box" that processes signals:

Adding wires and `WireListener`s to the system. In response, a new value is written to the data container by a decision-making function: `Wire.data(CounterDataKeys.COUNT, (oldValue) => newValue)`.

```typescript
class CounterController {
  constructor() {
    // 1. scope, string key, handler function
    Wire.add(this, CounterSignals.INCREASE, (payload: any, wireId: number) => {
      // 4. the handler processes the signal asynchronously;
      // the new value may be a function of the previous value or a plain value
      Wire.data(CounterDataKeys.COUNT, (previous: any): number => {
        const count = previous as number;
        // 6. update the data container
        return (count ?? 0) + 1;
      });
    });
    // The DECREASE handler is in the source code
  }
}
```

Since there is no Model "box" in the counter example, the controller updates data itself in steps 4 and 6.

#### Steps: 2, 7 — the view subscribes to data changes and knows how to update itself:

```typescript
class CounterView {
  constructor(element: HTMLElement) {
    // 2. subscribe to data changes
    const counter = Wire.data<number>(CounterDataKeys.COUNT);
    counter.subscribe((value) => {
      // 7. render the new value
      this.render(value);
    });
    this.render(counter.value);
  }

  render(count: number | null | undefined): void {
    this.element.innerHTML = `${count ?? 0}`;
  }
}
```

#### Step: 3 — another view translates a UI event into a signal:

```typescript
class CounterButton {
  constructor(element: HTMLButtonElement, signal: string) {
    element.onclick = async () => {
      element.disabled = true;
      // 3. translate the click into a signal
      await Wire.send(signal);
      element.disabled = false;
    };
  }
}
```

#### Steps: 4, 5 — a middleware observing the system:

Implement `IWireMiddleware` and register it with `Wire.middleware(...)` to observe `onAdd`, `onSend`, `onRemove`, `onData`, `onDataError`, and the optional `onReset` hook. The send scope is forwarded to `onSend`. See `examples/counter/src/middleware/CounterMiddleware.ts` for a middleware that persists values.

## UML / design

The class diagram source is [`uml/configuration.puml`](uml/configuration.puml) and the generated image is [`uml/configuration.png`](uml/configuration.png). The Dart implementation keeps its own diagram in [wire_dart/uml](https://github.com/WiresWare/wire_dart/tree/master/uml). Both libraries follow the shared behavior contract in [PARITY.md](PARITY.md).

## Wire API

All methods below are static.

### `Wire`

```typescript
static add(scope: object, signal: string, listener: WireListener, replies?: number): IWire
static addMany(scope: object, map: Map<string, WireListener> | Record<string, WireListener>): void
static async send(signal: string, payload?: any | null, scope?: object | null): Promise<IWireSendResults>
static data<T>(key: string, value?: T | WireValueFunction<T> | null, getter?: WireDataGetter<T> | null): IWireData<T>

static attach(wire: IWire): void
static async detach(wire: IWire): Promise<boolean>
static async remove(options: { signal?: string | null; scope?: object | null; listener?: WireListener | null }): Promise<boolean>
static has(options: { signal?: string; wire?: IWire }): boolean
static get(options: { signal?: string; scope?: object; listener?: WireListener; wireId?: number }): Array<IWire | undefined>
static async purge(withMiddleware?: boolean): Promise<void>
static middleware(value: IWireMiddleware): void
static put(instance: object, lock?: IWireDataLockToken): any
static find(instanceType: any): any
```

`send` invokes matching listeners in registration order. A listener's non-null return value is collected into `WireSendResults.list`. A throwing listener does not stop the chain; its error becomes a `WireSendError` in `errors`.

### `WireSendResults`

```typescript
interface IWireSendResults {
  get list(): Array<any>;
  get hasError(): boolean;
  get errors(): Array<IWireSendError>;
  get errorsString(): string;
  get signalHasNoSubscribers(): boolean;
}
```

`errorsString` joins messages and errors with newlines, matching the Dart implementation. `signalHasNoSubscribers` is computed after the send from the signal registry.

### `WireListener` and value functions

```typescript
type WireListener = (payload: any, wireId: number) => void;
type WireDataListener<T> = (value: WireDataValue<T>) => Promise<void> | void;
type WireValueFunction<T> = (previous: WireDataValue<T>) => WireDataValue<T>;
type WireDataValue<T> = T | null | undefined;
```

A wire's identifier is passed as the listener's second argument; `Wire.get({ wireId })` retrieves that wire.

### `WireData<T>`

`Wire.data(key)` always returns a `WireData` instance. Its value starts as `undefined` and `isSet` becomes true only after a non-null value is set. `remove()` clears the value and unregisters the instance.

```typescript
interface IWireData<T> {
  get isSet(): boolean;
  get isLocked(): boolean;
  get isGetter(): boolean;
  get key(): string;
  get value(): WireDataValue<T>;
  set value(input: WireDataValue<T>);
  set getter(value: WireDataGetter<T>);
  get numberOfListeners(): number;
  get listenersExecutionMode(): WireDataListenersExecutionMode;
  set listenersExecutionMode(mode: WireDataListenersExecutionMode);

  lock(token: IWireDataLockToken): boolean;
  unlock(token: IWireDataLockToken): boolean;
  refresh(value: WireDataValue<T>): Promise<void>;
  reset(): Promise<void>;
  remove(clean?: boolean): Promise<void>;
  subscribe(listener: WireDataListener<T>): IWireData<T>;
  unsubscribe(listener?: WireDataListener<T>, immediate?: boolean): Promise<IWireData<T>>;
  hasListener(listener: WireDataListener<T>): boolean;
}
```

`listenersExecutionMode` defaults to `SEQUENTIAL` and can be set per instance. `SEQUENTIAL` awaits each listener, reporting errors to `WireMiddleware.onDataError` without stopping the loop. `PARALLEL` runs all listeners and reports each error separately. Every value assignment delivers its own refresh, so rapid successive writes deliver all intermediate values in order.

### `WireMiddleware`

```typescript
interface IWireMiddleware {
  onAdd(wire: IWire): void;
  onSend(signal: string, payload?: any | null, scope?: object | null): void;
  onRemove(signal: string, scope?: object | null, listener?: WireListener | null): void;
  onData(key: string, prevValue?: any | null, nextValue?: any | null): void;
  onDataError(error: Error, key: string, value: any): void;
  onReset?(key: string, prevValue?: any | null): void;
}
```

`onReset` is optional: when absent, reset falls back to `onData(key, previousValue, undefined)`.

## Utilities

These are exported from the package root:

- `WireCommand<T>` — base command with `execute()`.
- `WireCommandWithRequiredData<T>` — command whose `whenReady` promise resolves once all required keys are available; it rejects if a key is missing.
- `WireWithWireData<T>` — `getData`, `has`, `hasNot`, `get`, `getMany`, `update`, `reset`, `remove`.
- `WireWithDatabase` — `exist`, `retrieve`, `persist` (JSON-stringified values), `delete`.
- `WireWithWhenReady` — a `whenReady` promise for asynchronously initialised components.
- `WireDatabaseService` — abstract database contract; provide your own implementation.

`get` rejects with a typed `Error` when a key is missing. The database service contract is fully asynchronous: `init`, `exist`, `retrieve`, `save`, `delete`.

## API behavior and caveats

- `Wire.add(..., replies)` controls automatic removal: `0` (default) responds indefinitely; `N > 0` removes the wire after N responses. The wire is unregistered **before** its listener runs on the last reply, so a handler that re-sends the signal cannot re-trigger itself.
- `Wire.get` accumulates results from every supplied criterion; combining `signal` and `scope` can return duplicates.
- `remove` applies all supplied filters and reports success only when a wire was actually removed.
- `Wire.data(key, getter: fn)` computes the value on demand and locks the data. Combining a getter with a value throws `WR:3004`; subscribing to or unsubscribing from a getter throws `WR:3005`.
- A lock uses identity comparison via `WireDataLockToken.equal`. `Wire.put` locks the registered instance so it cannot be overwritten.
- `Wire.data(key, null)` is a no-op; use `Wire.data(key).remove()` to clear it.
- `Wire.middleware(...)` throws `WR:2001` if the same instance is registered twice.
- `unsubscribe(listener)` waits for in-flight refreshes; `unsubscribe(listener, true)` removes the listener immediately, preventing a just-scheduled invocation.
- Missing data in `WireWithWireData.get` rejects with a typed `Error`, and `WireCommandWithRequiredData.whenReady` propagates that rejection.

## Error codes

Both implementations share the same codes:

| Code | Meaning |
|---|---|
| `WR:1001` | Wire already registered |
| `WR:2001` | Middleware already registered |
| `WR:3000` | Listener is null |
| `WR:3001` | WireData value change blocked by a lock token |
| `WR:3003` | WireData is a getter and cannot be modified |
| `WR:3004` | Value cannot be supplied together with a getter |
| `WR:3005` | Cannot subscribe to or unsubscribe from a getter |
| `WR:3006` | A signal listener threw an error |
| `WR:4001` | Cannot put an already existing instance without unlocking |
| `WR:4002` | Instance not found |

## Development status

The Dart library ships `WireViewerMiddleware` and an external `wire_viewer` package; both are **in development** and not ready for general use. There is no TypeScript viewer equivalent yet.

## Examples

- [`examples/counter`](examples/counter) — the counter app used above.
- [`examples/todo-commands`](examples/todo-commands) — TodoMVC with commands.
- [`examples/features`](examples/features) — additional API examples.

## License

MIT. See [LICENSE](LICENSE).
