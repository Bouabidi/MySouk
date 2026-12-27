import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RequestUser } from '../auth/auth.types';
import { ToggleWishlistDto } from './dto/toggle-wishlist.dto';
import { WishlistService } from './wishlist.service';

@Controller('api/wishlist')
@UseGuards(AuthGuard)
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}
  @Get() list(@CurrentUser() user: RequestUser) { return this.wishlist.list(user.id); }
  @Post('toggle') toggle(@CurrentUser() user: RequestUser, @Body() dto: ToggleWishlistDto) {
    return this.wishlist.toggle(user.id, dto.productId);
  }
}
