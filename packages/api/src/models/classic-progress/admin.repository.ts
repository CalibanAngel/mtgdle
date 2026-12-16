import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Brackets, DataSource, EntityMetadata } from 'typeorm';
import { isUUID } from 'class-validator';
import { ClassicStatus } from '@mtgdle/shared-types';
import type {
  AdminCardImage,
  AdminColumn,
  AdminDay,
  AdminRow,
  AdminRows,
  AdminTable,
} from '@mtgdle/shared-types';
import { CardFaceEntity } from '../card/card-face/card-face.schema';
import type { ClassicCard } from '../classic-catalogue/classic-card';
import { CustomRepository } from '../../repository/custom-repository.decorator';
import { CustomRepositoryBase } from '../../repository/custom-repository.absctract';
import { ClassicProgress } from './classic-progress';
import { ClassicProgressEntity } from './classic-progress.schema';

const tableLabels = {
  card: 'Cartes',
  set: 'Éditions',
  playable_card: 'Cartes jouables',
  card_face: 'Faces de cartes',
  card_image_uris: 'Images',
  mana_cost: 'Coûts de mana',
  game: 'Défis historiques',
  classic_catalogue: 'Catalogue Classic',
  classic_daily: 'Défis Classic',
  classic_progress: 'Progressions Classic',
} as const;

type AdminTableName = keyof typeof tableLabels;

function isAdminTableName(table: string): table is AdminTableName {
  return Object.hasOwn(tableLabels, table);
}

function cardImage(name: unknown, ...sources: unknown[]): AdminCardImage[] {
  for (const source of sources) {
    if (typeof source !== 'string' || !URL.canParse(source)) continue;

    const url = new URL(source);

    if (
      url.origin === 'https://cards.scryfall.io' &&
      !url.username &&
      !url.password
    )
      return [{ name: typeof name === 'string' ? name : null, url: url.href }];
  }

  return [];
}

@Injectable()
@CustomRepository(ClassicProgressEntity)
export class AdminRepository extends CustomRepositoryBase<ClassicProgress> {
  constructor(private readonly database: DataSource) {
    super(database);
  }

  private tableMetadata(table: string): EntityMetadata {
    if (!isAdminTableName(table))
      throw new NotFoundException('Table non disponible.');

    const meta = this.database.entityMetadatas.find(
      (m) => m.tableName === table,
    );

    if (!meta) throw new NotFoundException('Table non disponible.');

    return meta;
  }

  private columns(meta: EntityMetadata): AdminColumn[] {
    return meta.columns.map((c) => ({
      name: c.propertyName,
      type: `${typeof c.type === 'function' ? c.type.name : c.type}${c.isArray ? '[]' : ''}`,
      primary: c.isPrimary,
      nullable: c.isNullable,
    }));
  }

  async tables(): Promise<AdminTable[]> {
    return Promise.all(
      Object.entries(tableLabels).map(async ([name, label]) => {
        const meta = this.tableMetadata(name);

        return {
          name,
          label,
          count: await this.database.getRepository(meta.target).count(),
          columns: this.columns(meta),
        };
      }),
    );
  }

  private tableQuery(meta: EntityMetadata) {
    const query = this.database
      .getRepository(meta.target)
      .createQueryBuilder('row');

    query.select([]);

    for (const column of meta.columns)
      query.addSelect(`row.${column.propertyPath}`, column.propertyName);

    return query;
  }

  async rows(
    table: string,
    options: {
      page: number;
      pageSize: number;
      q: string;
      sort?: string;
      order: 'ASC' | 'DESC';
    },
  ): Promise<AdminRows> {
    const meta = this.tableMetadata(table);
    const sort = meta.columns.find(
      (c) =>
        c.propertyName ===
        (options.sort || meta.primaryColumns[0].propertyName),
    );

    if (!sort || ['json', 'jsonb'].includes(String(sort.type)) || sort.isArray)
      throw new BadRequestException('Colonne de tri inconnue.');

    const query = this.tableQuery(meta);

    if (options.q.trim()) {
      const searchable = meta.columns.filter((c) =>
        ['text', 'varchar', 'uuid', 'enum', 'date', 'simple-array'].includes(
          String(c.type),
        ),
      );

      if (searchable.length)
        query.andWhere(
          new Brackets((sub) => {
            for (const column of searchable)
              sub.orWhere(
                `CAST(row.${column.propertyPath} AS text) ILIKE :search`,
              );

            if (table === 'classic_catalogue')
              sub.orWhere("(row.data ->> 'name') ILIKE :search");
          }),
          { search: `%${options.q.trim().replace(/[\\%_]/g, '\\$&')}%` },
        );
    }

    query.orderBy(`row.${sort.propertyPath}`, options.order);

    for (const key of meta.primaryColumns)
      if (key !== sort) query.addOrderBy(`row.${key.propertyPath}`, 'ASC');

    const total = await query.getCount();
    const rows: Record<string, unknown>[] = await query
      .offset((options.page - 1) * options.pageSize)
      .limit(options.pageSize)
      .getRawMany();

    return {
      table,
      total,
      page: options.page,
      pageSize: options.pageSize,
      columns: this.columns(meta),
      rows: rows.map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([key, value]) => {
            const text =
              typeof value === 'string' ? value : JSON.stringify(value);

            return [key, text?.length > 240 ? `${text.slice(0, 240)}…` : value];
          }),
        ),
      ),
    };
  }

  async row(table: string, keyText: string): Promise<Record<string, unknown>> {
    const meta = this.tableMetadata(table);
    let key: Record<string, unknown>;

    try {
      key = JSON.parse(keyText) as Record<string, unknown>;
    } catch {
      throw new BadRequestException('Clé invalide.');
    }

    if (
      !key ||
      typeof key !== 'object' ||
      Array.isArray(key) ||
      Object.keys(key).length !== meta.primaryColumns.length ||
      meta.primaryColumns.some(
        (c) =>
          !(c.propertyName in key) ||
          typeof key[c.propertyName] !== 'string' ||
          (c.type === 'uuid' && !isUUID(key[c.propertyName])),
      )
    )
      throw new BadRequestException('Clé invalide.');

    const query = this.tableQuery(meta);

    for (const column of meta.primaryColumns)
      query.andWhere(`row.${column.propertyPath} = :${column.propertyName}`, {
        [column.propertyName]: key[column.propertyName],
      });

    const row = await query.getRawOne<Record<string, unknown>>();

    if (!row) throw new NotFoundException('Ligne introuvable.');

    return row;
  }

  async rowDetail(table: string, key: string): Promise<AdminRow> {
    const data = await this.row(table, key);

    return { data, images: await this.rowImages(table, data) };
  }

  private async rowImages(
    table: string,
    row: Record<string, unknown>,
  ): Promise<AdminCardImage[]> {
    if (table === 'classic_catalogue') {
      const card = row.data as Partial<ClassicCard> | undefined;

      return cardImage(card?.name, card?.previewImage, card?.image);
    }

    if (table === 'card_image_uris')
      return cardImage(null, row.normal, row.large, row.png, row.small);

    if (table !== 'card' && table !== 'card_face' && table !== 'playable_card')
      return [];

    const id = table === 'playable_card' ? row.cardId : row.id;

    if (typeof id !== 'string') return [];

    const faces = await this.database.getRepository(CardFaceEntity).find({
      where: table === 'card_face' ? { id } : { cardId: id },
      relations: { imageUris: true },
      order: { name: 'ASC' },
    });

    const images = faces.flatMap(({ name, imageUris }) =>
      cardImage(
        name,
        imageUris?.normal,
        imageUris?.large,
        imageUris?.png,
        imageUris?.small,
      ),
    );

    return [...new Map(images.map((image) => [image.url, image])).values()];
  }

  async statistics(
    since: string,
    until: string,
  ): Promise<{
    days: AdminDay[];
    distribution: { guesses: number; count: number }[];
  }> {
    const query = this.createQueryBuilder('progress').where(
      'progress.day >= :since AND progress.day <= :until',
      { since, until },
    );
    const rows = await query
      .clone()
      .select('progress.day', 'day')
      .addSelect('COUNT(*)', 'sessions')
      .addSelect(
        'COUNT(*) FILTER (WHERE jsonb_array_length(progress.guesses) > 0)',
        'players',
      )
      .addSelect('COUNT(*) FILTER (WHERE progress.status = :won)', 'won')
      .addSelect(
        'COUNT(*) FILTER (WHERE progress.status = :abandoned)',
        'abandoned',
      )
      .addSelect('SUM(jsonb_array_length(progress.guesses))', 'guesses')
      .addSelect(
        'COALESCE(SUM(jsonb_array_length(progress.guesses)) FILTER (WHERE progress.status = :won), 0)',
        'winningGuesses',
      )
      .addSelect('COUNT(*) FILTER (WHERE progress.hintUsed)', 'reduceHints')
      .addSelect('COUNT(*) FILTER (WHERE progress.artUsed)', 'artHints')
      .addSelect('COUNT(*) FILTER (WHERE progress.textUsed)', 'textHints')
      .setParameters({
        won: ClassicStatus.Won,
        abandoned: ClassicStatus.Abandoned,
      })
      .groupBy('progress.day')
      .orderBy('progress.day', 'DESC')
      .getRawMany<Record<string, string>>();
    const days = rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          key === 'day' ? value : Number(value),
        ]),
      ),
    ) as unknown as AdminDay[];
    const distribution = await query
      .clone()
      .select('jsonb_array_length(progress.guesses)', 'guesses')
      .addSelect('COUNT(*)', 'count')
      .andWhere('progress.status = :won', { won: ClassicStatus.Won })
      .groupBy('jsonb_array_length(progress.guesses)')
      .orderBy('jsonb_array_length(progress.guesses)', 'ASC')
      .getRawMany<{ guesses: number; count: string }>();

    return {
      days,
      distribution: distribution.map((row) => ({
        guesses: Number(row.guesses),
        count: Number(row.count),
      })),
    };
  }
}
