import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import { hashPassword } from './password.util';
import { LoginDto, RegisterDto, UpdateProfileDto } from './dto/auth.dto';
import { RequestUser } from './auth.types';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  private async snapshot(user: RequestUser) {
    const [cart, wishlist, addresses] = await Promise.all([
      this.prisma.cartItem.findMany({ where: { userId: user.id } }),
      this.prisma.wishlist.findMany({ where: { userId: user.id }, orderBy: { productId: 'asc' } }),
      this.prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] }),
    ]);
    return {
      user,
      cart: cart.map(({ id, productId, quantity, selectedVariants, unitPrice }) => ({
        key: id, productId, quantity, selectedVariants, unitPrice,
      })),
      wishlist: wishlist.map(({ productId }) => productId),
      addresses: addresses.map(({ userId: _userId, ...address }) => address),
    };
  }

  async register(dto: RegisterDto) {
    const passwordHash = hashPassword(dto.password);
    let user: RequestUser;
    try {
      user = await this.prisma.user.create({
        data: { id: `usr-${randomBytes(12).toString('hex')}`, name: dto.name, email: dto.email, passwordHash, helpfulVotes: [] },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
    return this.session(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid email or password.');
    const [salt, key] = user.passwordHash.split(':');
    if (!salt || !key) throw new UnauthorizedException('Invalid email or password.');
    const stored = Buffer.from(key || '', 'hex');
    const derived = scryptSync(dto.password, salt, 64);
    if (stored.length !== derived.length || !timingSafeEqual(stored, derived)) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const { id, name, email, role, createdAt } = user;
    return this.session({ id, name, email, role, createdAt });
  }

  private async session(user: RequestUser) {
    const token = await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.role });
    return { token, ...await this.snapshot(user) };
  }

  me(user: RequestUser) {
    return this.snapshot(user);
  }

  async updateProfile(user: RequestUser, dto: UpdateProfileDto) {
    const updated = await this.prisma.user.update({
      where: { id: user.id }, data: { name: dto.name },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    return { user: updated };
  }
}
