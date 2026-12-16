import { Injectable, Logger } from '@nestjs/common';
import { ClassicCatalogueRepository } from './classic-catalogue.repository';
import type { ClassicCataloguePreparation } from './classic-catalogue';
import type { ScryfallCard } from '@scryfall/api-types';
import { ScryfallBulkDataService } from '../../infrastructure/external/scryfall/bulk-data/scryfall-bulk-data.service';
import { standard, toClassicCard } from './classic-catalogue.mapper';
import {
  classicManualSelection,
  classicStapleRankLimit,
} from './classic-catalogue-selection';

type Printing = ScryfallCard.Normal | ScryfallCard.Flip;

interface Printings {
  first?: Printing;
  standardArt?: Printing;
  fallbackArt?: Printing;
}

const earlier = (a: Printing, b?: Printing) =>
  !b || `${a.released_at}/${a.id}` < `${b.released_at}/${b.id}`;

@Injectable()
export class ClassicCatalogueService {
  private readonly logger = new Logger(ClassicCatalogueService.name);

  constructor(
    private readonly repository: ClassicCatalogueRepository,
    private readonly bulk: ScryfallBulkDataService,
  ) {}

  async prepare(checkOnly = false): Promise<ClassicCataloguePreparation> {
    const manualNames = new Set([
      ...Object.values(classicManualSelection).flat(),
      ...(await this.repository.manualNames()),
    ]);
    const names = new Set(manualNames);
    const entries = new Map<string, Printings>();

    await this.bulk.importCardsFromFile(true, (batch) => {
      for (const card of batch) {
        const manual = manualNames.has(card.name);

        if (
          (card.layout !== 'normal' && !(manual && card.layout === 'flip')) ||
          (!manual &&
            (card.edhrec_rank ?? Infinity) > classicStapleRankLimit) ||
          card.lang !== 'en' ||
          !card.games.includes('paper') ||
          !card.oracle_id
        )
          continue;

        names.add(card.name);
        const entry = entries.get(card.oracle_id) || {};
        const isStandardPrinting = standard(card);

        if (earlier(card, entry.first)) entry.first = card;

        if (isStandardPrinting && earlier(card, entry.standardArt)) {
          entry.standardArt = card;
        } else if (
          !isStandardPrinting &&
          manual &&
          !card.oversized &&
          !['silver', 'gold'].includes(card.border_color) &&
          card.image_uris?.normal &&
          earlier(card, entry.fallbackArt)
        ) {
          entry.fallbackArt = card;
        }

        entries.set(card.oracle_id, entry);
      }

      return Promise.resolve();
    });

    const preparedNames = new Set<string>();
    const cards = [...entries].flatMap(([id, entry]) => {
      const { first } = entry;
      const art = entry.standardArt ?? entry.fallbackArt;

      if (!first || !art) return [];

      preparedNames.add(first.name);
      const reference =
        first.layout === 'flip' ? { ...first, ...first.card_faces[0] } : first;

      return [toClassicCard(id, reference, art)];
    });

    if (!cards.length)
      throw new Error('No eligible cards: nothing was changed.');

    const missing = [...manualNames].filter((name) => !preparedNames.has(name));

    if (missing.length) {
      this.logger.warn(
        `Manual selections without eligible printings: ${missing.join('; ')}`,
      );
    }

    this.logger.log(
      `Catalogue: ${cards.length} logical cards from ${names.size} selected names.`,
    );

    if (!checkOnly) await this.repository.refresh(cards);

    return { cards: cards.length, selectedNames: names.size };
  }
}
