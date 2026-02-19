import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  ParseIntPipe,
  ParseBoolPipe,
} from '@nestjs/common';
import { HsnCodesService } from './hsn-codes.service';
import { CreateHsnCodeDto, UpdateHsnCodeDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../auth/guards';
import { Roles } from '../decorators';

@Controller('hsn-codes')
export class HsnCodesController {
  constructor(private readonly hsnCodesService: HsnCodesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(@Body() createHsnCodeDto: CreateHsnCodeDto) {
    return this.hsnCodesService.create(createHsnCodeDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PHARMACIST')
  findAll(
    @Query('is_active', new ParseBoolPipe({ optional: true })) isActive?: boolean,
  ) {
    return this.hsnCodesService.findAll(isActive);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'PHARMACIST')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.hsnCodesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateHsnCodeDto: UpdateHsnCodeDto,
  ) {
    return this.hsnCodesService.update(id, updateHsnCodeDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.hsnCodesService.remove(id);
  }
}