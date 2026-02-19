import { IsString, IsOptional, MinLength, MaxLength, IsUrl } from 'class-validator';

export class CreateBrandDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  brand_name: string;

  @IsOptional()
  @IsString()
  origin_country?: string;

  @IsOptional()
  @IsString()
  manufacturer_name?: string;

  @IsOptional()
  @IsUrl()
  web_url?: string;
}