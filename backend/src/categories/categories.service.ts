import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';
@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async create(createCategoryDto: CreateCategoryDto) {
    // Check if category already exists
    const existing = await this.prisma.categories.findFirst({
      where: { category_name: createCategoryDto.category_name },
    });

    if (existing) {
      throw new ConflictException('Category with this name already exists');
    }

    const category = await this.prisma.categories.create({
      data: createCategoryDto,
    });

    return {
      message: 'Category created successfully',
      category,
    };
  }

  async findAll() {
    const categories = await this.prisma.categories.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { category_name: 'asc' },
    });

    return {
      data: categories.map(cat => ({
        category_id: cat.category_id,
        category_name: cat.category_name,
        description: cat.description,
        product_count: cat._count.products,
      })),
    };
  }

  async findOne(id: number, page: number = 1, limit: number = 20) {
    const category = await this.prisma.categories.findUnique({
      where: { category_id: id },
      include: {
        products: {
          where: { is_active: true },
          select: {
            product_id: true,
            product_name: true,
            generic_name: true,
            brands: {
              select: {
                brand_id: true,
                brand_name: true,
              },
            },
            is_active: true,
          },
          skip: (page - 1) * limit,
          take: limit,
        },
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const totalProducts = category._count.products;

    return {
      category_id: category.category_id,
      category_name: category.category_name,
      description: category.description,
      products: category.products.map(p => ({
        product_id: p.product_id.toString(),
        product_name: p.product_name,
        generic_name: p.generic_name,
        brand_name: p.brands?.brand_name,
        is_active: p.is_active,
      })),
      meta: {
        total: totalProducts,
        page,
        limit,
        total_pages: Math.ceil(totalProducts / limit),
      },
    };
  }

  async update(id: number, updateCategoryDto: UpdateCategoryDto) {
    // Check if category exists
    const category = await this.prisma.categories.findUnique({
      where: { category_id: id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check if new name conflicts with existing category
    if (updateCategoryDto.category_name) {
      const existing = await this.prisma.categories.findFirst({
        where: {
          category_name: updateCategoryDto.category_name,
          category_id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException('Category with this name already exists');
      }
    }

    const updated = await this.prisma.categories.update({
      where: { category_id: id },
      data: updateCategoryDto,
    });

    return {
      message: 'Category updated successfully',
      category: updated,
    };
  }

  async remove(id: number) {
    // Check if category exists
    const category = await this.prisma.categories.findUnique({
      where: { category_id: id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check if category has products
    if (category._count.products > 0) {
      throw new BadRequestException(
        `Cannot delete category with ${category._count.products} products. Remove products first.`
      );
    }

    await this.prisma.categories.delete({
      where: { category_id: id },
    });

    return {
      message: 'Category deleted successfully',
    };
  }
}