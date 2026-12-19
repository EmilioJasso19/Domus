import { Equals } from 'class-validator';
import { CreateUserDto } from '../../users/dto/create-user.dto';

export class SignUpDto extends CreateUserDto {
  @Equals(true, {
    message: 'La cuenta debe estar a nombre de una persona de 18 años o más.',
  })
  adult_confirmed!: boolean;
}
