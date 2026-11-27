import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ToLowerCase, Trim } from '../../../common/transformers/trim.transformer';
import {
  PASSWORD_POLICY_MESSAGE,
  PASSWORD_POLICY_REGEX,
  PH_MOBILE_MESSAGE,
  PH_MOBILE_REGEX,
} from '../../../common/utils/password-policy';

export class CreateCustomerDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  lastName: string;

  @ToLowerCase()
  @IsEmail()
  @MaxLength(100)
  email: string;

  @IsString()
  @Matches(PASSWORD_POLICY_REGEX, { message: PASSWORD_POLICY_MESSAGE })
  password: string;

  @IsOptional()
  @Trim()
  @Matches(PH_MOBILE_REGEX, { message: PH_MOBILE_MESSAGE })
  phoneNumber?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(255)
  address?: string;
}
