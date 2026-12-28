import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../shared/presentation/dto/pagination-query.dto';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  ActorTypes,
  CurrentActor,
} from '../../../identity/infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../../identity/infrastructure/guards/actor.guard';
import { AuthGuard } from '../../../identity/infrastructure/guards/auth.guard';
import { CreateRecipientUseCase } from '../../application/use-cases/create-recipient.use-case';
import { DeleteRecipientUseCase } from '../../application/use-cases/delete-recipient.use-case';
import { ListMyRecipientsUseCase } from '../../application/use-cases/list-my-recipients.use-case';
import { UpdateRecipientUseCase } from '../../application/use-cases/update-recipient.use-case';
import { CreateRecipientDto, UpdateRecipientDto } from '../dto/recipient.dto';

@ApiTags('Destinatários')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('USER')
@Controller('recipients')
export class RecipientsController {
  constructor(
    private readonly createRecipientUseCase: CreateRecipientUseCase,
    private readonly listMyRecipientsUseCase: ListMyRecipientsUseCase,
    private readonly updateRecipientUseCase: UpdateRecipientUseCase,
    private readonly deleteRecipientUseCase: DeleteRecipientUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a saved recipient for the authenticated customer' })
  public create(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: CreateRecipientDto,
  ) {
    return this.createRecipientUseCase.execute({
      userId: actor.sub,
      fullName: dto.fullName,
      phone: dto.phone,
      addressLine: dto.addressLine,
      municipality: dto.municipality,
      province: dto.province,
      deliveryNotes: dto.deliveryNotes,
    });
  }

  @Get()
  @ApiOperation({ summary: 'List saved recipients for the authenticated customer' })
  public list(
    @CurrentActor() actor: AccessTokenClaims,
    @Query() query: PaginationQueryDto,
  ) {
    return this.listMyRecipientsUseCase.execute(actor.sub, query.page, query.limit);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update one of the authenticated customer recipients' })
  public update(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateRecipientDto,
  ) {
    return this.updateRecipientUseCase.execute({
      userId: actor.sub,
      recipientId: id,
      fullName: dto.fullName,
      phone: dto.phone,
      addressLine: dto.addressLine,
      municipality: dto.municipality,
      province: dto.province,
      deliveryNotes: dto.deliveryNotes,
    });
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of the authenticated customer recipients' })
  public remove(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.deleteRecipientUseCase.execute(actor.sub, id);
  }
}
