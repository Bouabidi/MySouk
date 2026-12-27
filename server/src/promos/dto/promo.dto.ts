import { IsNotEmpty, IsString } from 'class-validator';

export class PromoDto {
  @IsString() @IsNotEmpty() code!: string;
}
