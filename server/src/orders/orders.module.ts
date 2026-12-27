import { Module } from '@nestjs/common';
import { PromosModule } from '../promos/promos.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({ imports: [PromosModule], controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
