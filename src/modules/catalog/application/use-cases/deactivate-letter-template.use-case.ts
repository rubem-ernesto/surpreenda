import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  LetterTemplateOutput,
  toLetterTemplateOutput,
} from '../mappers/catalog-output.mapper';
import {
  LETTER_TEMPLATE_REPOSITORY_PORT,
  LetterTemplateRepositoryPort,
} from '../ports/letter-template-repository.port';

@Injectable()
export class DeactivateLetterTemplateUseCase {
  constructor(
    @Inject(LETTER_TEMPLATE_REPOSITORY_PORT)
    private readonly letterTemplateRepository: LetterTemplateRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(id: string): Promise<LetterTemplateOutput> {
    const template = await this.letterTemplateRepository.findById(id);
    if (!template) {
      throw new EntityNotFoundDomainException('LetterTemplate', id);
    }

    template.deactivate(this.clock.now());
    await this.letterTemplateRepository.save(template);
    return toLetterTemplateOutput(template);
  }
}
