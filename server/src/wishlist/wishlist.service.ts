import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}
  async list(userId: string) {
    const rows = await this.prisma.wishlist.findMany({ where: { userId }, orderBy: { productId: 'asc' } });
    return { wishlist: rows.map(({ productId }) => productId) };
  }
  async toggle(userId: string, productId: string) {
    const where = { userId_productId: { userId, productId } };
    if (await this.prisma.wishlist.findUnique({ where })) await this.prisma.wishlist.delete({ where });
    else await this.prisma.wishlist.create({ data: { userId, productId } });
    return this.list(userId);
  }
}
