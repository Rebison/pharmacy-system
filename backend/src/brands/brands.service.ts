import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBrandDto, UpdateBrandDto } from './dto';

@Injectable()
export class BrandsService {
  constructor(private prisma: PrismaService) {}

  async create(createBrandDto: CreateBrandDto) {
    // Check if brand already exists
    const existing = await this.prisma.brands.findFirst({
      where: { brand_name: createBrandDto.brand_name },
    });

    if (existing) {
      throw new ConflictException('Brand with this name already exists');
    }

    const brand = await this.prisma.brands.create({
      data: createBrandDto,
    });

    return {
      message: 'Brand created successfully',
      brand,
    };
  }

  async findAll(isActive?: boolean, search?: string) {
    const where: any = {};

    if (isActive !== undefined) {
      where.is_active = isActive;
    }

    if (search) {
      where.brand_name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const brands = await this.prisma.brands.findMany({
      where,
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { brand_name: 'asc' },
    });

    return {
      data: brands.map(brand => ({
        brand_id: brand.brand_id,
        brand_name: brand.brand_name,
        manufacturer_name: brand.manufacturer_name,
        origin_country: brand.origin_country,
        web_url: brand.web_url,
        product_count: brand._count.products,
        is_active: brand.is_active,
      })),
    };
  }

  async findOne(id: number) {
    const brand = await this.prisma.brands.findUnique({
      where: { brand_id: id },
      include: {
        products: {
          where: { is_active: true },
          select: {
            product_id: true,
            product_name: true,
            generic_name: true,
            is_active: true,
          },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return {
      brand_id: brand.brand_id,
      brand_name: brand.brand_name,
      manufacturer_name: brand.manufacturer_name,
      origin_country: brand.origin_country,
      web_url: brand.web_url,
      is_active: brand.is_active,
      products: brand.products.map(p => ({
        product_id: p.product_id.toString(),
        product_name: p.product_name,
        generic_name: p.generic_name,
        is_active: p.is_active,
      })),
    };
  }

  async update(id: number, updateBrandDto: UpdateBrandDto) {
    // Check if brand exists
    const brand = await this.prisma.brands.findUnique({
      where: { brand_id: id },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    // Check if new name conflicts
    if (updateBrandDto.brand_name) {
      const existing = await this.prisma.brands.findFirst({
        where: {
          brand_name: updateBrandDto.brand_name,
          brand_id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException('Brand with this name already exists');
      }
    }

    const updated = await this.prisma.brands.update({
      where: { brand_id: id },
      data: updateBrandDto,
    });

    return {
      message: 'Brand updated successfully',
      brand: updated,
    };
  }

  async remove(id: number) {
    // Check if brand exists
    const brand = await this.prisma.brands.findUnique({
      where: { brand_id: id },
      include: {
        _count: {
          select: { products: { where: { is_active: true } } },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    // Check if brand has active products
    if (brand._count.products > 0) {
      throw new BadRequestException(
        `Cannot delete brand with ${brand._count.products} active products. Deactivate or reassign products first.`
      );
    }

    // Soft delete by deactivating
    await this.prisma.brands.update({
      where: { brand_id: id },
      data: { is_active: false },
    });

    return {
      message: 'Brand deactivated successfully',
    };
  }
}