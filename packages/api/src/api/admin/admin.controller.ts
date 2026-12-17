import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AdminOnly } from '../../auth/admin-only.decorator';
import { adminValidationPipe } from './admin-validation.pipe';
import { AdminService } from './admin.service';
import {
  AdminHealthDto,
  AdminJobDto,
  AdminJobRequestDto,
  AdminRowDto,
  AdminRowQueryDto,
  AdminRowsDto,
  AdminRowsQueryDto,
  AdminStatisticsDto,
  AdminStatisticsQueryDto,
  AdminTableDto,
} from './admin.dto';

@ApiTags('administration')
@ApiCookieAuth('admin-session')
@AdminOnly()
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('health')
  @ApiOkResponse({ type: AdminHealthDto })
  health() {
    return this.service.health();
  }

  @Get('statistics')
  @ApiOkResponse({ type: AdminStatisticsDto })
  statistics(@Query(adminValidationPipe) query: AdminStatisticsQueryDto) {
    return this.service.statistics(query.days);
  }

  @Get('database')
  @ApiOkResponse({ type: [AdminTableDto] })
  tables() {
    return this.service.tables();
  }

  @Get('database/:table/rows')
  @ApiOkResponse({ type: AdminRowsDto })
  rows(
    @Param('table') table: string,
    @Query(adminValidationPipe) query: AdminRowsQueryDto,
  ) {
    return this.service.rows(table, query);
  }

  @Get('database/:table/row')
  @ApiOkResponse({ type: AdminRowDto })
  row(
    @Param('table') table: string,
    @Query(adminValidationPipe) query: AdminRowQueryDto,
  ) {
    return this.service.row(table, query.key);
  }

  @Get('jobs')
  @ApiOkResponse({ type: [AdminJobDto] })
  jobs() {
    return this.service.jobs();
  }

  @Post('jobs')
  @ApiCreatedResponse({ type: AdminJobDto })
  @ApiOperation({
    summary:
      'Start one existing Nest administrative service and return its tracking ID.',
  })
  start(@Body(adminValidationPipe) body: AdminJobRequestDto) {
    return this.service.start(body);
  }
}
