import {z} from 'zod';
import {apparelFieldLengths} from './fashion.js';

const apparelText = (length: number) => z.string().trim().max(length)
  .regex(/^[^\p{Cc}]*$/u, 'Use a single line of text.')
  .optional();

export const apparelVariantFields = {
  styleCode: apparelText(apparelFieldLengths.styleCode),
  size: apparelText(apparelFieldLengths.size),
  color: apparelText(apparelFieldLengths.color),
  brand: apparelText(apparelFieldLengths.brand),
};
