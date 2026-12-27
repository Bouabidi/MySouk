import { Body, Controller, Post } from '@nestjs/common';
import { PromoDto } from './dto/promo.dto';
import { PromosService } from './promos.service';

@Controller('api/promo')
export class PromosController {
  constructor(private readonly promos: PromosService) {}
  @Post('validate') validate(@Body() dto: PromoDto) { return this.promos.validate(dto.code); }
}
