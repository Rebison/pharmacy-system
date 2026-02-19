import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHsnCodeDto, UpdateHsnCodeDto } from './dto';

@Injectable()
export class HsnCodesService {
  constructor(private prisma: PrismaService) {}

  async create(createHsnCodeDto: CreateHsnCodeDto) {
    // Check if HSN code already exists
    const existing = await this.prisma.hsn_codes.findUnique({
      where: { hsn_code: createHsnCodeDto.hsn_code },
    });

    if (existing) {
      throw new ConflictException('HSN code already exists');
    }

    const hsnCode = await this.prisma.hsn_codes.create({
      data: createHsnCodeDto,
    });

    return {
      message: 'HSN code created successfully',
      hsn_code: hsnCode,
    };
  }

  async findAll(isActive?: boolean) {
    const where: any = {};

    if (isActive !== undefined) {
      where.is_active = isActive;
    }

    const hsnCodes = await this.prisma.hsn_codes.findMany({
      where,
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { hsn_code: 'asc' },
    });

    return {
      data: hsnCodes.map(hsn => ({
        hsn_id: hsn.hsn_id,
        hsn_code: hsn.hsn_code,
        description: hsn.description,
        gst_rate: Number(hsn.gst_rate),
        product_count: hsn._count.products,
        is_active: hsn.is_active,
      })),
    };
  }

  async findOne(id: number) {
    const hsnCode = await this.prisma.hsn_codes.findUnique({
      where: { hsn_id: id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!hsnCode) {
      throw new NotFoundException('HSN code not found');
    }

    return {
      hsn_id: hsnCode.hsn_id,
      hsn_code: hsnCode.hsn_code,
      description: hsnCode.description,
      gst_rate: Number(hsnCode.gst_rate),
      product_count: hsnCode._count.products,
      is_active: hsnCode.is_active,
    };
  }

  async update(id: number, updateHsnCodeDto: UpdateHsnCodeDto) {
    // Check if HSN code exists
    const hsnCode = await this.prisma.hsn_codes.findUnique({
      where: { hsn_id: id },
    });

    if (!hsnCode) {
      throw new NotFoundException('HSN code not found');
    }

    // Check if new code conflicts
    if (updateHsnCodeDto.hsn_code) {
      const existing = await this.prisma.hsn_codes.findFirst({
        where: {
          hsn_code: updateHsnCodeDto.hsn_code,
          hsn_id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException('HSN code already exists');
      }
    }

    const updated = await this.prisma.hsn_codes.update({
      where: { hsn_id: id },
      data: updateHsnCodeDto,
    });

    return {
      message: 'HSN code updated successfully',
      hsn_code: updated,
    };
  }

  async remove(id: number) {
    // Check if HSN code exists
    const hsnCode = await this.prisma.hsn_codes.findUnique({
      where: { hsn_id: id },
      include: {
        _count: {
          select: { products: { where: { is_active: true } } },
        },
      },
    });

    if (!hsnCode) {
      throw new NotFoundException('HSN code not found');
    }

    // Check if HSN code has active products
    if (hsnCode._count.products > 0) {
      throw new BadRequestException(
        `Cannot delete HSN code with ${hsnCode._count.products} active products.`
      );
    }

    // Soft delete by deactivating
    await this.prisma.hsn_codes.update({
      where: { hsn_id: id },
      data: { is_active: false },
    });

    return {
      message: 'HSN code deactivated successfully',
    };
  }
}