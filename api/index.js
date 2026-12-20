import { app } from '@azure/functions';
import { TableClient } from '@azure/data-tables';
import { isValid, totals } from './claps.js';

// 1行が「ある回に、ある端末が押した数」。合計は読むときに出すので、同時に押されても数が消えない
const table = TableClient.fromConnectionString(process.env.CLAPS_CONNECTION, 'claps');

app.http('total', {
  route: 'claps',
  methods: ['GET'],
  handler: async () => ({ jsonBody: totals(await Array.fromAsync(table.listEntities())), headers: { 'Cache-Control': 'no-store' } }),
});

app.http('clap', {
  route: 'claps/{episode}/{visitor}',
  methods: ['PUT'],
  handler: async request => {
    const { episode, visitor } = request.params;
    const count = await request.json().catch(() => null);
    if (!isValid(episode, visitor, count)) return { status: 400 };
    await table.upsertEntity({ partitionKey: episode, rowKey: visitor, count });
    return { status: 204 };
  },
});
