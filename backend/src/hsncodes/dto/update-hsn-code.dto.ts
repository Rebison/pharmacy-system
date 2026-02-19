import { PartialType } from '@nestjs/mapped-types';
import { CreateHsnCodeDto } from './create-hsn-code.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateHsnCodeDto extends PartialType(CreateHsnCodeDto) {
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}