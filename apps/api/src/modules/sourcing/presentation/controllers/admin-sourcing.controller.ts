import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { SourcingService } from '@/modules/sourcing/application/services/sourcing.service'
import {
  CreateDatasetDto,
  CreateProviderDto,
  DatasetQueryDto,
  ProviderQueryDto,
  SetDatasetRightsDto,
  UpdateProviderDto,
} from '@/modules/sourcing/presentation/dtos/sourcing-request.dto'
import {
  DatasetDto,
  DatasetPageDto,
  ProviderDto,
  ProviderPageDto,
} from '@/modules/sourcing/presentation/dtos/sourcing-response.dto'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-admin')
@ApiBearerAuth()
@Roles('ADMIN')
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('sourcing')
@Controller('marketplace/admin')
export class AdminSourcingController {
  constructor(private readonly sourcing: SourcingService) {}

  @Get('providers')
  @UseEnvelope()
  @ApiOperation({ summary: 'List data providers' })
  @ApiResponse({ status: 200, type: ProviderPageDto })
  listProviders(@Query() query: ProviderQueryDto): Promise<ProviderPageDto> {
    return this.sourcing.listProviders(query)
  }

  @Post('providers')
  @ApiOperation({ summary: 'Onboard a data provider' })
  @ApiResponse({ status: 201, type: ProviderDto })
  createProvider(@Body() dto: CreateProviderDto): Promise<ProviderDto> {
    return this.sourcing.createProvider(dto)
  }

  @Patch('providers/:id')
  @ApiOperation({ summary: 'Update a provider contract or status' })
  @ApiResponse({ status: 200, type: ProviderDto })
  updateProvider(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProviderDto,
  ): Promise<ProviderDto> {
    return this.sourcing.updateProvider(id, dto)
  }

  @Get('datasets')
  @UseEnvelope()
  @ApiOperation({ summary: 'List purchased datasets' })
  @ApiResponse({ status: 200, type: DatasetPageDto })
  listDatasets(@Query() query: DatasetQueryDto): Promise<DatasetPageDto> {
    return this.sourcing.listDatasets(query)
  }

  @Post('datasets')
  @ApiOperation({ summary: 'Register a purchased dataset' })
  @ApiResponse({ status: 201, type: DatasetDto })
  createDataset(@Body() dto: CreateDatasetDto): Promise<DatasetDto> {
    return this.sourcing.createDataset(dto)
  }

  @Patch('datasets/:id/rights')
  @ApiOperation({ summary: 'Approve or reject redistribution rights' })
  @ApiResponse({ status: 200, type: DatasetDto })
  setDatasetRights(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetDatasetRightsDto,
  ): Promise<DatasetDto> {
    return this.sourcing.setDatasetRights(id, dto.rightsStatus)
  }
}
