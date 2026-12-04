import { Wire } from 'wire-ts';
import CounterDataKeys from '@/constants/CounterDataKeys';

class CounterView {
  constructor(component: HTMLElement) {
    console.log('> CounterView -> constructor', { component });
    let previous: number;
    const count = Wire.data<number>(CounterDataKeys.COUNT);
    const render = async (count: number) => {
      component.innerHTML = `
        ${count}
        <sup style='font-size: 0.5em; color: lightgrey;'>
          ${previous ?? '-'}
        </sup>
      `;
      previous = count;
    };
    count.subscribe(async (value) => render(value ?? 0));
    render(count.value ?? 0);
  }
}

export default CounterView;
