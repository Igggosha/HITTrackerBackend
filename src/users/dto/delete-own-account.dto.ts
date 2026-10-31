// EN: Requires an explicit, account-specific confirmation before permanent self-service deletion.
// UK: Вимагає явного підтвердження, прив'язаного до акаунта, перед безповоротним self-service видаленням.

import { IsEmail, IsIn } from 'class-validator';

export class DeleteOwnAccountDto {
  @IsEmail()
  email!: string;

  @IsIn([true])
  confirmed!: true;
}
