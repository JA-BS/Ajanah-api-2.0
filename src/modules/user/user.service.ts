import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { PrismaService } from "@/common/prisma/prisma.service";
import { CreateUserDto } from "./dtos/sign-up.dto";
import * as bcrypt from "bcrypt";
import { UserNotFoundException } from "./exceptions/UserNotFound.exception";

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}
 async createUser(createUserDto: CreateUserDto): Promise<any> {
    try {
      // Check if user already exists
      const existingUser = await this.prisma.user.findUnique({
        where: { email: createUserDto.email },
      });

      if (existingUser) {
        throw new ConflictException('User with this email already exists');
      }

      // Hash the password
      const hashedPassword = await bcrypt.hash(createUserDto.password, 12);


      const user = await this.prisma.user.create({
        data: {
          firstname: createUserDto.fullname.split(' ')[0],
          lastname: createUserDto.fullname.split(' ').slice(1).join(' '),
          email: createUserDto.email,
          password: hashedPassword,
          role: createUserDto.role || 'alumni',
    
        },
      });

      return { message: 'User created successfully', userId: user.id };
     
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      
      if (error.code === 'P2002') {
        throw new ConflictException('User with this email already exists');
      }
      
      throw new InternalServerErrorException('Failed to create user');
    }

  }
async findUserByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async validateUserEmailExists(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email: email } });
    if (!user) {
      throw new UserNotFoundException();
    }
  }
  async validateUserExists(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
  }
}