import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async create(createProductDto: CreateProductDto) {
    // Check if product code already exists
    const existing = await this.prisma.products.findUnique({
      where: { product_code: createProductDto.product_code },
    });

    if (existing) {
      throw new ConflictException('Product with this code already exists');
    }

    // Verify foreign keys exist
    await this.verifyReferences(
      createProductDto.category_id,
      createProductDto.hsn_id,
      createProductDto.brand_id,
    );

    const product = await this.prisma.products.create({
      data: createProductDto,
      include: {
        brands: true,
        categories: true,
        hsn_codes: true,
      },
    });

    return {
      message: 'Product created successfully',
      product: this.formatProduct(product),
    };
  }

  async findAll(query: ProductsQueryDto) {
    const { 
      page = 1, 
      limit = 20, 
      search, 
      category_id, 
      brand_id, 
      requires_prescription, 
      is_otc, 
      is_controlled_substance, 
      is_active = true, 
      sort_by = 'name_asc' 
    } = query;

    // Build where clause
    const where: any = { is_active };

    if (search) {
      where.OR = [
        { product_name: { contains: search, mode: 'insensitive' } },
        { generic_name: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category_id) where.category_id = category_id;
    if (brand_id) where.brand_id = brand_id;
    if (requires_prescription !== undefined) where.requires_prescription = requires_prescription;
    if (is_otc !== undefined) where.is_otc = is_otc;
    if (is_controlled_substance !== undefined) where.is_controlled_substance = is_controlled_substance;

    // Build orderBy clause
    let orderBy: any = {};
    switch (sort_by) {
      case 'name_asc':
        orderBy = { product_name: 'asc' };
        break;
      case 'name_desc':
        orderBy = { product_name: 'desc' };
        break;
      case 'newest':
        orderBy = { created_at: 'desc' };
        break;
      default:
        orderBy = { product_name: 'asc' };
    }

    const [products, total] = await Promise.all([
      this.prisma.products.findMany({
        where,
        include: {
          brands: true,
          categories: true,
          hsn_codes: true,
          warehouse_inventory: {
            select: {
              quantity_available: true,
              selling_price: true,
              mrp: true,
            },
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.products.count({ where }),
    ]);

    return {
      data: products.map(p => this.formatProductList(p)),
      meta: {
        total,
        page,
        limit,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: bigint) {
    const product = await this.prisma.products.findUnique({
      where: { product_id: id },
      include: {
        brands: true,
        categories: true,
        hsn_codes: true,
        warehouse_inventory: {
          include: {
            warehouses: {
              select: {
                warehouse_id: true,
                warehouse_name: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.formatProductDetail(product);
  }

  async update(id: bigint, updateProductDto: UpdateProductDto) {
    // Check if product exists
    const product = await this.prisma.products.findUnique({
      where: { product_id: id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Check if new product code conflicts
    if (updateProductDto.product_code) {
      const existing = await this.prisma.products.findFirst({
        where: {
          product_code: updateProductDto.product_code,
          product_id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException('Product with this code already exists');
      }
    }

    // Verify references if provided
    if (updateProductDto.category_id || updateProductDto.hsn_id || updateProductDto.brand_id) {
      await this.verifyReferences(
        updateProductDto.category_id,
        updateProductDto.hsn_id,
        updateProductDto.brand_id,
      );
    }

    // Extract relation IDs and build nested connect syntax for Prisma update
    const { brand_id, category_id, hsn_id, ...rest } = updateProductDto;
    const data: any = { ...rest };

    if (brand_id !== undefined) {
      data.brands = brand_id ? { connect: { brand_id } } : { disconnect: true };
    }
    if (category_id !== undefined) {
      data.categories = { connect: { category_id } };
    }
    if (hsn_id !== undefined) {
      data.hsn_codes = { connect: { hsn_id } };
    }

    const updated = await this.prisma.products.update({
      where: { product_id: id },
      data,
      include: {
        brands: true,
        categories: true,
        hsn_codes: true,
      },
    });

    return {
      message: 'Product updated successfully',
      product: this.formatProduct(updated),
    };
  }

  async remove(id: bigint) {
    const product = await this.prisma.products.findUnique({
      where: { product_id: id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Soft delete
    await this.prisma.products.update({
      where: { product_id: id },
      data: { is_active: false },
    });

    return {
      message: 'Product deactivated successfully',
    };
  }

  async getSearchSuggestions(query: string, limit: number = 10) {
    if (query.length < 2) {
      return { suggestions: [] };
    }

    const products = await this.prisma.products.findMany({
      where: {
        is_active: true,
        OR: [
          { product_name: { contains: query, mode: 'insensitive' } },
          { generic_name: { contains: query, mode: 'insensitive' } },
        ],
      },
      include: {
        brands: {
          select: { brand_name: true },
        },
      },
      take: limit,
    });

    return {
      suggestions: products.map(p => ({
        product_id: p.product_id.toString(),
        product_name: p.product_name,
        generic_name: p.generic_name,
        brand_name: p.brands?.brand_name,
        requires_prescription: p.requires_prescription,
      })),
    };
  }

  // Helper methods
  private async verifyReferences(categoryId?: number, hsnId?: number, brandId?: number) {
    if (categoryId) {
      const category = await this.prisma.categories.findUnique({ where: { category_id: categoryId } });
      if (!category) throw new NotFoundException('Category not found');
    }

    if (hsnId) {
      const hsn = await this.prisma.hsn_codes.findUnique({ where: { hsn_id: hsnId } });
      if (!hsn) throw new NotFoundException('HSN code not found');
    }

    if (brandId) {
      const brand = await this.prisma.brands.findUnique({ where: { brand_id: brandId } });
      if (!brand) throw new NotFoundException('Brand not found');
    }
  }

  private formatProduct(product: any) {
    return {
      product_id: product.product_id.toString(),
      product_code: product.product_code,
      product_name: product.product_name,
      generic_name: product.generic_name,
      brand: product.brands ? {
        brand_id: product.brands.brand_id,
        brand_name: product.brands.brand_name,
      } : null,
      category: {
        category_id: product.categories.category_id,
        category_name: product.categories.category_name,
      },
      hsn_code: {
        hsn_id: product.hsn_codes.hsn_id,
        hsn_code: product.hsn_codes.hsn_code,
        gst_rate: Number(product.hsn_codes.gst_rate),
      },
      requires_prescription: product.requires_prescription,
      is_otc: product.is_otc,
      is_controlled_substance: product.is_controlled_substance,
      drug_schedule: product.drug_schedule,
      dosage_form: product.dosage_form,
      strength: product.strength,
      pack_size: product.pack_size,
      description: product.description,
      uses_and_benefits: product.uses_and_benefits,
      directions_for_use: product.directions_for_use,
      faq: product.faq ? (typeof product.faq === 'string' ? JSON.parse(product.faq) : product.faq) : null,
      is_active: product.is_active,
      created_at: product.created_at,
      updated_at: product.updated_at,
    };
  }

  private formatProductList(product: any) {
    const inventory = product.warehouse_inventory || [];
    const totalStock = inventory.reduce((sum: number, inv: any) => sum + inv.quantity_available, 0);
    const prices = inventory.map((inv: any) => Number(inv.selling_price)).filter((p: number) => p > 0);

    return {
      product_id: product.product_id.toString(),
      product_code: product.product_code,
      product_name: product.product_name,
      generic_name: product.generic_name,
      brand: product.brands ? {
        brand_id: product.brands.brand_id,
        brand_name: product.brands.brand_name,
      } : null,
      category: {
        category_id: product.categories.category_id,
        category_name: product.categories.category_name,
      },
      hsn_id: product.hsn_id,
      hsn_code: product.hsn_codes ? {
        hsn_id: product.hsn_codes.hsn_id,
        hsn_code: product.hsn_codes.hsn_code,
        gst_rate: Number(product.hsn_codes.gst_rate),
      } : null,
      requires_prescription: product.requires_prescription,
      is_otc: product.is_otc,
      is_controlled_substance: product.is_controlled_substance,
      dosage_form: product.dosage_form,
      strength: product.strength,
      pack_size: product.pack_size,
      description: product.description,
      uses_and_benefits: product.uses_and_benefits,
      directions_for_use: product.directions_for_use,
      faq: product.faq ? (typeof product.faq === 'string' ? JSON.parse(product.faq) : product.faq) : null,
      pricing: prices.length > 0 ? {
        min_price: Math.min(...prices),
        max_price: Math.max(...prices),
        avg_price: prices.reduce((a: number, b: number) => a + b, 0) / prices.length,
      } : null,
      stock_status: totalStock > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK',
      total_available_quantity: totalStock,
      is_active: product.is_active,
    };
  }

  private formatProductDetail(product: any) {
    const inventoryByWarehouse = product.warehouse_inventory.reduce((acc: any, inv: any) => {
      const warehouseId = inv.warehouses.warehouse_id;
      if (!acc[warehouseId]) {
        acc[warehouseId] = {
          warehouse_id: warehouseId,
          warehouse_name: inv.warehouses.warehouse_name,
          batches: [],
          total_quantity: 0,
        };
      }
      acc[warehouseId].batches.push({
        batch_number: inv.batch_number,
        quantity_available: inv.quantity_available,
        expiry_date: inv.expiry_date,
        mrp: Number(inv.mrp),
        selling_price: Number(inv.selling_price),
      });
      acc[warehouseId].total_quantity += inv.quantity_available;
      return acc;
    }, {});

    const totalStock = product.warehouse_inventory.reduce(
      (sum: number, inv: any) => sum + inv.quantity_available,
      0
    );

    return {
      ...this.formatProduct(product),
      warehouse_inventory: Object.values(inventoryByWarehouse),
      total_stock: totalStock,
      stock_status: totalStock > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK',
    };
  }
}