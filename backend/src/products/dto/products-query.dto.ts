import { IsOptional, IsString, IsNumber, IsBoolean, IsIn, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ProductsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  category_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  brand_id?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  requires_prescription?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_otc?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_controlled_substance?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  is_active?: boolean = true;

  @IsOptional()
  @IsIn(['name_asc', 'name_desc', 'price_asc', 'price_desc', 'newest'])
  sort_by?: string = 'name_asc';
}