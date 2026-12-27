import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsDefined, IsIn, IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AddressDto } from '../../addresses/dto/address.dto';
import { CartItemDto } from '../../cart/dto/cart.dto';

export class OrderAddressDto extends AddressDto {
  @IsOptional() @IsString() id?: string;
}

export class CreateOrderDto {
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => CartItemDto)
  items!: CartItemDto[];
  @IsDefined() @IsObject() @ValidateNested() @Type(() => OrderAddressDto)
  address!: OrderAddressDto;
  @IsOptional() @IsIn(['standard', 'express', 'sameday'])
  deliveryMethod?: 'standard' | 'express' | 'sameday';
  @IsOptional() @IsIn(['card', 'cod', 'mysoukpay'])
  paymentMethod?: 'card' | 'cod' | 'mysoukpay';
  @IsOptional() @IsString() promoCode?: string | null;
  @IsOptional() @IsIn(['USD', 'EUR', 'AED', 'GBP'])
  currency?: 'USD' | 'EUR' | 'AED' | 'GBP';
}
