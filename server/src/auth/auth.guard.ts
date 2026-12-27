import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
import { AuthenticatedRequest, COOKIE_NAME } from './auth.types';

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ')
      ? header.slice(7).trim()
      : (req.cookies as Record<string, string> | undefined)?.[COOKIE_NAME];
    if (!token) return true;

    let subject: string | undefined;
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token);
      subject = payload.sub;
    } catch {
      return true;
    }
    if (subject) {
      req.user = (await this.prisma.user.findUnique({
        where: { id: subject },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      })) ?? undefined;
    }
    return true;
  }
}

@Injectable()
export class AuthGuard extends OptionalAuthGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!context.switchToHttp().getRequest<AuthenticatedRequest>().user) {
      throw new UnauthorizedException('Authentication required');
    }
    return true;
  }
}
