import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import { RequestUser } from '../auth/auth.types';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(productId: string) {
    return { reviews: await this.prisma.review.findMany({ where: { productId }, orderBy: { date: 'desc' } }) };
  }

  async create(productId: string, dto: CreateReviewDto, user?: RequestUser) {
    if (!await this.prisma.product.findUnique({ where: { id: productId }, select: { id: true } })) {
      throw new NotFoundException('Product not found');
    }
    const [review] = await this.prisma.$transaction([
      this.prisma.review.create({ data: {
        id: `rev-${randomBytes(12).toString('hex')}`, productId, userId: user?.id,
        author: user?.name || dto.author?.trim() || 'MySouk Customer',
        rating: dto.rating, title: dto.title, comment: dto.comment,
        date: new Date().toISOString().slice(0, 10), verified: Boolean(user),
        helpful: 0, language: dto.language || 'en',
      } }),
      this.prisma.product.update({ where: { id: productId }, data: { reviewCount: { increment: 1 } } }),
    ]);
    return { review };
  }

  async helpful(id: string, user?: RequestUser) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Review not found');
    if (user) {
      const current = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { helpfulVotes: true } });
      const votes = Array.isArray(current.helpfulVotes) ? current.helpfulVotes.filter((value): value is string => typeof value === 'string') : [];
      if (votes.includes(id)) return { review };
      const [, updated] = await this.prisma.$transaction([
        this.prisma.user.update({ where: { id: user.id }, data: { helpfulVotes: [...votes, id] } }),
        this.prisma.review.update({ where: { id }, data: { helpful: { increment: 1 } } }),
      ]);
      return { review: updated };
    }
    return { review: await this.prisma.review.update({ where: { id }, data: { helpful: { increment: 1 } } }) };
  }
}
