import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Administrator } from './administrator.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Administrator])],
  exports: [TypeOrmModule],
})
export class AdministratorsModule {}
