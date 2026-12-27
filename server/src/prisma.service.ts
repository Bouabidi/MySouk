import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { loadAppConfig } from './config/app-config';
import { assertRuntimeRoleSafe } from './database/role-guard';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
    if (loadAppConfig().isDeployed) {
      try {
        await assertRuntimeRoleSafe(this);
      } catch (error) {
        await this.$disconnect();
        throw error;
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
