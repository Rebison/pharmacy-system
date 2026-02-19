import {
  IsString,
  IsNumber,
  IsBoolean,
  IsOptional,
  MinLength,
  MaxLength,
  IsArray
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  product_code: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  product_name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  generic_name?: string;

  @IsOptional()
  @IsNumber()
  brand_id?: number;

  @IsNumber()
  category_id: number;

  @IsNumber()
  hsn_id: number;

  @IsOptional()
  @IsBoolean()
  requires_prescription?: boolean;

  @IsOptional()
  @IsBoolean()
  is_otc?: boolean;

  @IsOptional()
  @IsBoolean()
  is_controlled_substance?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  drug_schedule?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  dosage_form?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  strength?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  pack_size?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  uses_and_benefits?: string;

  @IsOptional()
  @IsString()
  directions_for_use?: string;

  @IsOptional()
  @IsArray()
  faq?: any;
}