import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateReviewDto {
  @IsOptional() @IsString() @MaxLength(80) author?: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @MinLength(1) @MaxLength(140) title!: string;
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @MinLength(1) @MaxLength(1200) comment!: string;
  @IsOptional() @IsIn(['en', 'ar', 'fr', 'de']) language?: string;
}
