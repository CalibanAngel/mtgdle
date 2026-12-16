import { Logger } from '@nestjs/common';
import {
  hasActivated,
  standard,
  toClassicCard,
} from '../../packages/api/src/models/classic-catalogue/classic-catalogue.mapper';
import { ClassicCatalogueService } from '../../packages/api/src/models/classic-catalogue/classic-catalogue.service';

describe('Classic catalogue selection', () => {
  it('should combine curated cards, manual additions and top staples when preparing the catalogue', async () => {
    const repository = {
      manualNames: jest.fn().mockResolvedValue(['My manual card']),
      refresh: jest.fn(),
    };
    const printing = {
      layout: 'normal',
      lang: 'en',
      games: ['paper'],
      released_at: '2000-01-01',
      set_name: 'Example Set',
      type_line: 'Instant',
      rarity: 'rare',
      image_uris: { normal: '/card.jpg' },
    };
    const card = (name: string, edhrec_rank?: number) => ({
      ...printing,
      name,
      id: name,
      oracle_id: name,
      edhrec_rank,
    });
    const bulk = {
      importCardsFromFile: jest.fn(async (_local, onBatch) => {
        await onBatch([
          card('Black Lotus', 1),
          card('My manual card', 999),
          card('Ranked staple', 200),
          card('Outside the cutoff', 201),
          {
            ...card('Ms. Bumbleflower'),
            full_art: true,
            border_color: 'borderless',
          },
          {
            ...card("Erayo, Soratami Ascendant // Erayo's Essence"),
            layout: 'flip',
            cmc: 2,
            card_faces: [
              {
                name: 'Erayo, Soratami Ascendant',
                type_line: 'Legendary Creature — Moonfolk Monk',
                oracle_text: 'Flying',
              },
            ],
          },
        ]);
      }),
    };
    const warnings = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    try {
      const service = new ClassicCatalogueService(
        repository as never,
        bulk as never,
      );

      await expect(service.prepare()).resolves.toMatchObject({ cards: 5 });
      expect(repository.refresh.mock.calls[0][0]).toMatchObject([
        { name: 'Black Lotus' },
        { name: 'My manual card' },
        { name: 'Ranked staple' },
        { name: 'Ms. Bumbleflower', previewImage: '/card.jpg' },
        {
          name: 'Erayo, Soratami Ascendant',
          mana: 2,
          types: ['Creature'],
          oracleText: 'Flying',
        },
      ]);
      expect(warnings).toHaveBeenCalledWith(
        expect.stringContaining('Fire Lord Azula'),
      );
    } finally {
      warnings.mockRestore();
    }
  });
});

describe('Classic catalogue eligibility', () => {
  it('should use the standard printing rarity when an earlier promo has a different rarity', () => {
    const promo = {
      name: 'Go for the Throat',
      rarity: 'rare',
      set_name: 'Friday Night Magic 2011',
      released_at: '2011-01-01',
      type_line: 'Instant',
    };
    const standardPrinting = {
      rarity: 'uncommon',
      image_uris: { small: '/mbs-small.jpg', normal: '/mbs-normal.jpg' },
    };

    expect(toClassicCard('oracle-id', promo, standardPrinting)).toMatchObject({
      rarity: 'uncommon',
      image: '/mbs-small.jpg',
      edition: 'Friday Night Magic 2011',
      released: '2011-01-01',
    });
  });
  it('should keep only standard art when classifying printing treatments', () => {
    expect(standard({ border_color: 'black' })).toBe(true);
    expect(standard({ border_color: 'white' })).toBe(true);
    expect(standard({ border_color: 'borderless' })).toBe(false);
    expect(standard({ frame_effects: ['showcase'] })).toBe(false);
    expect(standard({ frame_effects: ['extendedart'] })).toBe(false);
    expect(standard({ full_art: true })).toBe(false);
    expect(standard({ promo: true })).toBe(false);
  });
  it('should detect only activated abilities when parsing rules text and keywords', () => {
    expect(hasActivated({ oracle_text: '{T}: Add {U}.' })).toBe(true);
    expect(
      hasActivated({
        oracle_text: 'Creatures you control have "{T}: Add {G}."',
      }),
    ).toBe(false);
    expect(
      hasActivated({
        oracle_text: 'Flying (This is reminder text: not an ability.)',
      }),
    ).toBe(false);
    expect(
      hasActivated({
        oracle_text: 'Whenever this creature attacks, draw a card.',
      }),
    ).toBe(false);
    expect(
      hasActivated({ keywords: ['Equip'], oracle_text: 'Equip {2}' }),
    ).toBe(true);
    expect(hasActivated({ keywords: ['Ward'], oracle_text: 'Ward {2}' })).toBe(
      false,
    );
  });
});
