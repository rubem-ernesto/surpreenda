import { Inject, Injectable } from '@nestjs/common';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import { LetterTemplate } from '../../domain/entities/letter-template.entity';
import {
  LetterTemplateOutput,
  toLetterTemplateOutput,
} from '../mappers/catalog-output.mapper';
import {
  LETTER_TEMPLATE_REPOSITORY_PORT,
  LetterTemplateRepositoryPort,
} from '../ports/letter-template-repository.port';

export { LetterTemplateOutput } from '../mappers/catalog-output.mapper';

export interface CreateLetterTemplateInput {
  title: string;
  occasion: string;
  body: string;
  isActive?: boolean;
}

@Injectable()
export class CreateLetterTemplateUseCase {
  constructor(
    @Inject(LETTER_TEMPLATE_REPOSITORY_PORT)
    private readonly letterTemplateRepository: LetterTemplateRepositoryPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: CreateLetterTemplateInput,
  ): Promise<LetterTemplateOutput> {
    const template = LetterTemplate.createNew({
      id: this.idGenerator.generate(),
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
