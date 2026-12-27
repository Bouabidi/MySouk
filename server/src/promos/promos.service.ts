import { Injectable, NotFoundException } from '@nestjs/common';

type PromoRule = { type: 'percent' | 'shipping'; value: number };
const PROMO_CODES: Record<string, PromoRule> = {
  SOUK10: { type: 'percent', value: 10 },
  WELCOME20: { type: 'percent', value: 20 },
  MYSOUK15: { type: 'percent', value: 15 },
  FREESHIP: { type: 'shipping', value: 100 },
};

@Injectable()
export class PromosService {
  getRule(code?: string | null): PromoRule | undefined {
    return code ? PROMO_CODES[code.trim().toUpperCase()] : undefined;
  }
  validate(code: string) {
    const normalized = code.trim().toUpperCase();
    const rule = this.getRule(normalized);
    if (!rule) throw new NotFoundException({ valid: false, error: 'Invalid promo code.' });
    return { valid: true, code: normalized, ...rule };
  }
}
