import { strictEqual } from 'assert';
import { parseIVInput } from '../utils/parseIVInput';

strictEqual(parseIVInput('', 0), '');
strictEqual(parseIVInput('1', 0), 1);
strictEqual(parseIVInput('1', 10), '1');
strictEqual(parseIVInput('12', 10), 12);
strictEqual(parseIVInput('0', 0), 0);
strictEqual(parseIVInput('9', 10), 10);
strictEqual(parseIVInput('16', 0), 15);
strictEqual(parseIVInput('-1', 0), null);
strictEqual(parseIVInput('1a', 0), null);
