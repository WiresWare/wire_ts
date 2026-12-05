import { Wire } from 'wire-ts';
import type { WireDataValue } from 'wire-ts';
import CounterDataKeys from '@/constants/CounterDataKeys';

class CounterView {
  constructor(component: HTMLElement) {
    console.log('> CounterView -> constructor', { component });
    let previous: WireDataValue<number>;
    const count = Wire.data<number>(CounterDataKeys.COUNT);
    const render = async (value: WireDataValue<number>) => {
      component.innerHTML = `
        ${value}
        <sup style='font-size: 0.5em; color: lightgrey;'>
          ${previous ?? '-'}
        </sup>
      `;
      previous = value;
    };
    count.subscribe(render);
    render(count.value);
  }
}

export default CounterView;
