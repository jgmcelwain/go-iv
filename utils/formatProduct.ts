import { formatValue } from './formatValue';

// 9db's SCP puts the stat product on a scale close to CP and drops the decimals.
export const getSCP = (product: number) => Math.floor(product ** (2 / 3) / 10);

// Stat products run to millions, so they're shown in thousands.
export const formatProduct = (product: number, showSCP: boolean) =>
  showSCP ? getSCP(product).toString() : formatValue(product / 1000, 2);
