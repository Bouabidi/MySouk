import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { ProductQueryDto } from './dto/product-query.dto';

@Controller('api')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('health') health() { return this.catalog.health(); }
  @Get('categories') categories() { return this.catalog.categories(); }
  @Get('products') products(@Query() query: ProductQueryDto) { return this.catalog.products(query); }
  @Get('products/:id') product(@Param('id') id: string) { return this.catalog.product(id); }
}
