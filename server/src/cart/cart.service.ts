import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { UpdateCartDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const items = await this.prisma.cartItem.findMany({ where: { userId } });
    return { cart: items.map(({ id, productId, quantity, selectedVariants, unitPrice }) => ({
      key: id, productId, quantity, selectedVariants, unitPrice,
    })) };
  }

  async replace(userId: string, dto: UpdateCartDto) {
    const keys = new Set(dto.cart.map((item) => item.key));
    if (keys.size !== dto.cart.length) throw new BadRequestException('Cart item keys must be unique.');
    const ids = [...new Set(dto.cart.map((item) => item.productId))];
    const count = await this.prisma.product.count({ where: { id: { in: ids } } });
    if (count !== ids.length) throw new BadRequestException('Cart contains an unknown product.');
    await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({ where: { userId } }),
      this.prisma.cartItem.createMany({ data: dto.cart.map((item) => ({
        id: item.key, userId, productId: item.productId, quantity: item.quantity,
        selectedVariants: item.selectedVariants, unitPrice: item.unitPrice,
      })) }),
    ]);
    return this.list(userId);
  }
}
