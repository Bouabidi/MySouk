import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsNumber, IsObject, IsString, Min, ValidateBy, ValidateNested } from 'class-validator';

export class CartItemDto {
  @IsString() @IsNotEmpty() key!: string;
  @IsString() @IsNotEmpty() productId!: string;
  @IsInt() @Min(1) quantity!: number;
  @IsObject()
  @ValidateBy({
    name: 'stringValues',
    validator: {
      validate: (value: unknown) => Boolean(value && typeof value === 'object' &&
        !Array.isArray(value) && Object.values(value).every((item) => typeof item === 'string')),
      defaultMessage: () => 'selectedVariants must contain only string values',
    },
  })
  selectedVariants!: Record<string, string>;
  @IsNumber() @Min(0) unitPrice!: number;
}

export class UpdateCartDto {
  @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => CartItemDto)
  cart!: CartItemDto[];
}
