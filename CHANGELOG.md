## Version 1.4.0

This release completes the functionality and documentation sync with the Dart implementation (`wire` 1.7.0). The shared behavior contract is recorded in `PARITY.md`.

### Breaking changes

- `Wire.many` was renamed to `Wire.addMany`; the internal layer lookup `getByWID` became `getByWireId`. No aliases are kept.
- `WireWithWireData.get` rejects with a typed `Error` instead of a string when a key is missing, and `WireCommandWithRequiredData.whenReady` now propagates that rejection instead of hanging.
- `WireDatabaseService` is an abstract contract with no implementation; provide your own service.
- `WireValueFunction<T>` now returns `WireDataValue<T>` instead of `void`.

### Behavior fixes and additions

- A wire that exhausts its replies is unregistered before its listener runs, so a re-sent signal cannot re-trigger it. `signalHasNoSubscribers` is computed once after the send.
- `remove` applies all supplied filters and reports success only when a wire was actually removed.
- Middleware `onSend` receives the send scope, and `onReset` is an optional hook with an `onData(key, previousValue, undefined)` fallback.
- `WireSendResults.errorsString` was added, matching the Dart implementation.
- `WireDataListenersExecutionMode`, `WireDataOnError`, `WireDataValue`, and `IWireWithWhenReady` are now exported from the package root; `IWireData` exposes `numberOfListeners`.
- Added tests for the replies race, remove/middleware behavior, public API surface, and utilities; added a test-name parity map to `PARITY.md`.

### Documentation

- README rewritten with accurate API signatures, behavior/caveats, utilities, error codes, and links to `wire_dart` and `PARITY.md`.
- Added a TypeScript UML diagram (`uml/configuration.puml` / `.png`) matching the Dart diagram.
