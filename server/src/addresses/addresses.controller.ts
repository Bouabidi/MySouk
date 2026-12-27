import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RequestUser } from '../auth/auth.types';
import { AddressDto } from './dto/address.dto';
import { AddressesService } from './addresses.service';

@Controller('api/addresses')
@UseGuards(AuthGuard)
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}
  @Get() list(@CurrentUser() user: RequestUser) { return this.addresses.list(user.id); }
  @Post() create(@CurrentUser() user: RequestUser, @Body() dto: AddressDto) { return this.addresses.create(user.id, dto); }
  @Delete(':id') remove(@CurrentUser() user: RequestUser, @Param('id') id: string) { return this.addresses.remove(user.id, id); }
  @Patch(':id/default') setDefault(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.addresses.setDefault(user.id, id);
  }
}
