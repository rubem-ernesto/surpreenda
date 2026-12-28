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

export interface UpdateLetterTemplateInput {
  id: string;
  title?: string;
  occasion?: string;
  body?: string;
  isActive?: boolean;
}

@Injectable()
export class UpdateLetterTemplateUseCase {
  constructor(
    @Inject(LETTER_TEMPLATE_REPOSITORY_PORT)
    private readonly letterTemplateRepository: LetterTemplateRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: UpdateLetterTemplateInput,
  ): Promise<LetterTemplateOutput> {
    const template = await this.letterTemplateRepository.findById(input.id);
    if (!template) {
      throw new EntityNotFoundDomainException('LetterTemplate', input.id);
    }

    template.update({
      title: input.title,
      occasion: input.occasion,
      body: input.body,
      isActive: input.isActive,
      now: this.clock.now(),
    });

    await this.letterTemplateRepository.save(template);
    return toLetterTemplateOutput(template);
  }
}
