import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { CreateOrderDetailDto } from './dto/create-order-detail.dto';
import { OrderDetailQueryDto } from './dto/order-detail-query.dto';
import { UpdateOrderDetailDto } from './dto/update-order-detail.dto';
import { OrderDetailsService } from './order-details.service';

@Controller('order-details')
export class OrderDetailsController {
  constructor(private readonly orderDetailsService: OrderDetailsService) {}

  @Get()
  findAll(@Query() query: OrderDetailQueryDto, @CurrentUser() user: AuthUser) {
    return this.orderDetailsService.findAll(query, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.orderDetailsService.findOne(id, user);
  }

  @Post()
  create(@Body() dto: CreateOrderDetailDto, @CurrentUser() user: AuthUser) {
    return this.orderDetailsService.create(dto, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderDetailDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orderDetailsService.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.orderDetailsService.remove(id, user);
  }
}
