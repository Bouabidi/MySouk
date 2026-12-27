import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { OptionalAuthGuard } from '../auth/auth.guard';
import { AuthenticatedRequest } from '../auth/auth.types';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewsService } from './reviews.service';

@Controller('api')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('products/:id/reviews') list(@Param('id') id: string) { return this.reviews.list(id); }
  @Post('products/:id/reviews') @UseGuards(OptionalAuthGuard)
  create(@Param('id') id: string, @Body() dto: CreateReviewDto, @Req() req: AuthenticatedRequest) {
    return this.reviews.create(id, dto, req.user);
  }
  @Post('reviews/:id/helpful') @UseGuards(OptionalAuthGuard)
  helpful(@Param('id') id: string, @Req() req: AuthenticatedRequest) { return this.reviews.helpful(id, req.user); }
}
