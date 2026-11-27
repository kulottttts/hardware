import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaymentMethod, PaymentStatus } from '../../../common/enums/payment.enum';
import { Trim } from '../../../common/transformers/trim.transformer';

export class UpdatePaymentDto {
  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'referenceNumber may only contain letters, numbers, and dashes',
  })
  referenceNumber?: string;
}
