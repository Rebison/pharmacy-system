import { IsString, IsOptional, MaxLength, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category_name: string;

  @IsOptional()
  @IsString()
  description?: string;
}