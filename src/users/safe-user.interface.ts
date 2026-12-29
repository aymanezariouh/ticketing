import { Role } from './role.enum';

export interface SafeUser {
  id: string;
  email: string;
  role: Role;
}
