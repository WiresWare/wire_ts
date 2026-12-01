import { WireWithWireData } from './with';
import { IWireCommand } from './interfaces';

export class WireCommand<T> implements IWireCommand {
  async execute(): Promise<T | null> {
    return Promise.resolve(null);
  }
}

export class WireCommandWithRequiredData<T = any> extends WireWithWireData<T> implements IWireCommand {
  get whenReady(): Promise<Map<string, T>> {
    return this._whenRequiredDataReady;
  }
  private readonly _whenRequiredDataReady: Promise<Map<string, T>>;
  constructor(requiredDataKeys: string[] = []) {
    super();
    this._whenRequiredDataReady = this.getMany(requiredDataKeys);
  }
  async execute(): Promise<any | null> {
    return null;
  }
}
