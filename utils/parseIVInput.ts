import { IV, MAX_IV } from '../data/iv';
import { IVFloor } from '../data/ivFloor';
import { tidyNumericInput } from './tidyNumericInput';

export function parseIVInput(text: string, floor: IVFloor) {
  if (text === '' || (text === '1' && floor > 1)) return text;
  if (!/^\d{1,2}$/.test(text)) return null;
  return tidyNumericInput<IV>(Number(text), floor, MAX_IV);
}
