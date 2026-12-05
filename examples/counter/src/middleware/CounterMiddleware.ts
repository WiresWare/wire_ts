import CounterDataKeys from '@/constants/CounterDataKeys';
import { WireWithDatabase } from 'wire-ts';
import type { IWireMiddleware, IWireDatabaseService } from 'wire-ts';

class CounterMiddleware extends WireWithDatabase implements IWireMiddleware {
  constructor(dbService: IWireDatabaseService) {
    console.log('dbService', dbService);
    super(dbService);
  }

  onAdd(_: any): void {}

  onData(key: string, prevValue?: any, nextValue?: any): void {
    console.log(`> CounterMiddleware -> onData - key: ${key} = ${nextValue} (${prevValue})`);
    if (key == CounterDataKeys.COUNT) {
      if (nextValue != null) {
        this.databaseService.save(CounterDataKeys.COUNT, nextValue.toString());
      } else {
        this.databaseService.exist(CounterDataKeys.COUNT).then((exist) => {
          exist && this.databaseService.delete(CounterDataKeys.COUNT);
        });
      }
    }
  }


  onRemove(_: string, __?: object | null, ___?: any | null): void {}


  onSend(_: string, __?: any, ___?: object | null): void {}

  onDataError(error: Error, key: string, value: any): void {
    console.error(`> CounterMiddleware -> onDataError - key: ${key} = ${value} (${error})`);
  }
}

export default CounterMiddleware;
