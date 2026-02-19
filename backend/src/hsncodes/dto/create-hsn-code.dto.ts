import { IsString, IsOptional, IsNumber, Min, Max, Length } from 'class-validator';

export class CreateHsnCodeDto {
  @IsString()
  @Length(4, 20)
  hsn_code: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  gst_rate: number;
}