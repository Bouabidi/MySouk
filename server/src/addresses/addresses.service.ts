import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import { AddressDto } from './dto/address.dto';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}
  async list(userId: string) {
    const addresses = await this.prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] });
    return { addresses: addresses.map(({ userId: _userId, ...address }) => address) };
  }
  async create(userId: string, dto: AddressDto) {
    const address = await this.prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId } });
      const isDefault = Boolean(dto.isDefault || count === 0);
      if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.create({ data: {
        id: `addr-${randomBytes(12).toString('hex')}`, userId, fullName: dto.fullName,
        phone: dto.phone?.trim() || '', street: dto.street, city: dto.city, country: dto.country,
        postalCode: dto.postalCode?.trim() || '', isDefault,
      } });
    });
    const { userId: _userId, ...publicAddress } = address;
    return { address: publicAddress, ...await this.list(userId) };
  }
  async remove(userId: string, id: string) {
    await this.prisma.address.deleteMany({ where: { userId, id } });
    return this.list(userId);
  }
  async setDefault(userId: string, id: string) {
    await this.prisma.$transaction(async (tx) => {
      if (!await tx.address.findFirst({ where: { userId, id }, select: { id: true } })) {
        throw new NotFoundException('Address not found');
      }
      await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      await tx.address.update({ where: { id }, data: { isDefault: true } });
    });
    return this.list(userId);
  }
}
