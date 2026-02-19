import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { BrandsModule } from './brands/brands.module';
import { HsnCodesModule } from './hsncodes/hsn-codes.module';

const imports = [
  PrismaModule,
  AuthModule,
  ProductsModule,
  CategoriesModule,
  BrandsModule,
  HsnCodesModule,
  ConfigModule.forRoot({ isGlobal: true })
]

@Module({
  imports: imports,
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
