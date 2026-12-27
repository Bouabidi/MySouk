import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Product } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { ProductQueryDto } from './dto/product-query.dto';

function localizedText(value: Prisma.JsonValue, key: string): string {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const text = value[key];
    return typeof text === 'string' ? text : '';
  }
  return '';
}

function serializeProduct({ categoryId, ...product }: Product) {
  return { ...product, category: categoryId };
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async health() {
    const [products, categories, users] = await Promise.all([
      this.prisma.product.count(), this.prisma.category.count(), this.prisma.user.count(),
    ]);
    return { status: 'ok', service: 'mysouk-api', timestamp: new Date().toISOString(), products, categories, users };
  }

  async categories() {
    return { categories: await this.prisma.category.findMany({ orderBy: { id: 'asc' } }) };
  }

  async products(query: ProductQueryDto) {
    const brands = query.brand?.split(',').map((brand) => brand.trim()).filter(Boolean) ?? [];
    const all = await this.prisma.product.findMany({
      where: {
        ...(query.category && query.category !== 'all' ? { categoryId: query.category } : {}),
        ...(brands.length ? { brand: { in: brands } } : {}),
        ...(query.fast === 'true' ? { isFastDelivery: true } : {}),
        ...(query.inStock === 'true' ? { stock: { gt: 0 } } : {}),
        ...(query.minRating !== undefined ? { rating: { gte: Number(query.minRating) } } : {}),
        ...(query.minPrice !== undefined || query.maxPrice !== undefined
          ? { price: { ...(query.minPrice !== undefined && { gte: Number(query.minPrice) }), ...(query.maxPrice !== undefined && { lte: Number(query.maxPrice) }) } }
          : {}),
      },
    });
    const text = query.q?.trim().toLowerCase() ?? '';
    const list = all.filter((product) => {
      if (text) {
        const haystack = [
          product.brand, ...['en', 'ar', 'fr', 'de'].map((lang) => localizedText(product.title, lang)),
          localizedText(product.description, 'en'), product.categoryId,
        ].join(' ').toLowerCase();
        if (!haystack.includes(text)) return false;
      }
      if (query.deals === 'true') {
        const isDeal = Array.isArray(product.badges) && product.badges.includes('deal');
        if (!isDeal && !(product.originalPrice && product.originalPrice > product.price)) return false;
      }
      return true;
    });
    switch (query.sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'rating': list.sort((a, b) => b.rating - a.rating); break;
      case 'newest': list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
      case 'reviews': list.sort((a, b) => b.reviewCount - a.reviewCount); break;
    }
    return { products: list.map(serializeProduct), total: list.length };
  }

  async product(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    const reviews = await this.prisma.review.findMany({ where: { productId: id }, orderBy: { date: 'desc' } });
    return { product: serializeProduct(product), reviews };
  }
}
