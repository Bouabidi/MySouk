import { IsIn, IsNumberString, IsOptional, IsString } from 'class-validator';

export class ProductQueryDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsNumberString() minPrice?: string;
  @IsOptional() @IsNumberString() maxPrice?: string;
  @IsOptional() @IsNumberString() minRating?: string;
  @IsOptional() @IsIn(['true', 'false']) fast?: string;
  @IsOptional() @IsIn(['true', 'false']) inStock?: string;
  @IsOptional() @IsIn(['true', 'false']) deals?: string;
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsIn(['featured', 'price-asc', 'price-desc', 'rating', 'newest', 'reviews']) sort?: string;
}
