import { Controller, Get } from '@nestjs/common';

@Controller('test')
export class TestController {
  @Get('hello')
  hello() {
    return { message: 'Hello, world!' };
  }
}
