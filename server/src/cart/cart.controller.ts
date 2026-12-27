import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RequestUser } from '../auth/auth.types';
import { UpdateCartDto } from './dto/cart.dto';
import { CartService } from './cart.service';

@Controller('api/cart')
@UseGuards(AuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}
  @Get() list(@CurrentUser() user: RequestUser) { return this.cart.list(user.id); }
  @Put() replace(@CurrentUser() user: RequestUser, @Body() dto: UpdateCartDto) { return this.cart.replace(user.id, dto); }
}
