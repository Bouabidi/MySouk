import { BadRequestException, Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { PromosService } from '../promos/promos.service';
import { CreateOrderDto } from './dto/create-order.dto';

const DELIVERY_RATES = {
  standard: { days: 5, fee: 7.99 },
  express: { days: 2, fee: 12.99 },
  sameday: { days: 0, fee: 18.99 },
};

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;
function serializeOrder(order: OrderWithItems) {
  return {
    id: order.id, createdAt: order.createdAt, status: order.status,
    items: order.items.map(({ key, productId, quantity, selectedVariants, unitPrice }) => ({
      key, productId, quantity, selectedVariants, unitPrice,
    })),
    subtotal: order.subtotal, shipping: order.shipping, discount: order.discount, tax: order.tax,
    total: order.total, currency: order.currency, promoCode: order.promoCode ?? undefined,
    address: order.address, deliveryMethod: order.deliveryMethod, paymentMethod: order.paymentMethod,
    estimatedDelivery: order.estimatedDelivery,
  };
}

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService, private readonly promos: PromosService) {}

  async list(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId }, include: { items: true }, orderBy: { createdAt: 'desc' },
    });
    return { orders: orders.map(serializeOrder) };
  }

  async create(userId: string, dto: CreateOrderDto) {
    const products = await this.prisma.product.findMany({ where: { id: { in: dto.items.map((item) => item.productId) } } });
    const byId = new Map(products.map((product) => [product.id, product]));
    const verifiedItems: Prisma.OrderItemCreateManyOrderInput[] = [];
    let subtotal = 0;
    for (const item of dto.items) {
      const product = byId.get(item.productId);
      if (!product) continue;
      const quantity = Math.max(1, Math.min(product.stock || 99, item.quantity));
      let delta = 0;
      if (Array.isArray(product.variants)) {
        for (const variantId of Object.values(item.selectedVariants)) {
          const variant = product.variants.find((entry) =>
            entry !== null && typeof entry === 'object' && !Array.isArray(entry) && entry.id === variantId);
          if (variant && typeof variant === 'object' && !Array.isArray(variant) && typeof variant.priceDelta === 'number') {
            delta += variant.priceDelta;
          }
        }
      }
      const unitPrice = Math.max(1, Math.round((product.price + delta) * 100) / 100);
      subtotal += unitPrice * quantity;
      verifiedItems.push({ key: item.key, productId: product.id, quantity, selectedVariants: item.selectedVariants, unitPrice });
    }
    if (!verifiedItems.length) throw new BadRequestException('No valid products in order.');
    const promoCode = dto.promoCode?.trim().toUpperCase();
    const rule = this.promos.getRule(promoCode);
    const discount = rule?.type === 'percent' ? Math.round(subtotal * rule.value) / 100 : 0;
    const deliveryMethod = dto.deliveryMethod ?? 'express';
    const rate = DELIVERY_RATES[deliveryMethod];
    const shipping = deliveryMethod !== 'sameday' && (subtotal >= 50 || rule?.type === 'shipping') ? 0 : rate.fee;
    const tax = Math.round((subtotal - discount) * 5) / 100;
    const total = Math.max(0, Math.round((subtotal - discount + shipping + tax) * 100) / 100);
    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + rate.days);

    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          id: `MS-${new Date().getFullYear()}-${randomInt(100000, 1000000)}`, userId,
          status: 'processing', subtotal: Math.round(subtotal * 100) / 100,
          shipping, discount, tax, total, currency: dto.currency ?? 'USD',
          promoCode: rule ? promoCode : null,
          address: { ...dto.address }, deliveryMethod, paymentMethod: dto.paymentMethod ?? 'card',
          estimatedDelivery, items: { createMany: { data: verifiedItems } },
        },
        include: { items: true },
      });
      await tx.cartItem.deleteMany({ where: { userId } });
      return created;
    });
    return { order: serializeOrder(order) };
  }
}
