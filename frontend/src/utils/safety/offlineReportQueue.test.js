import { createReportOutbox } from './offlineReportQueue';

const report = { clientReportId: 'local-report-id', fortId: 'rajgad', description: 'Fallen tree near the entrance.' };
function setup(deliver = jest.fn().mockResolvedValue({ id: 'server-id' })) {
  let online = false;
  const stored = new Map();
  const outbox = createReportOutbox({
    save: async row => stored.set(row.clientReportId, row),
    list: async () => [...stored.values()],
    remove: async id => stored.delete(id),
    deliver, online: () => online,
  });
  return { ...outbox, stored, deliver, reconnect: () => { online = true; } };
}

test('keeps one offline record and prevents overlapping uploads', async () => {
  const queue = setup();
  const first = await queue.submit(report);
  const second = await queue.submit(report);
  expect(first).toEqual(second);
  expect(queue.stored.size).toBe(1);
  expect(queue.deliver).not.toHaveBeenCalled();
  queue.reconnect();
  const sync = queue.sync();
  expect(queue.sync()).toBe(sync);
  await sync;
  expect(queue.deliver).toHaveBeenCalledTimes(1);
  expect(queue.stored.size).toBe(0);
});

test('queues failed network requests but preserves rejected reports for editing', async () => {
  const queue = setup(jest.fn()
    .mockRejectedValueOnce(Object.assign(new Error('Disconnected'), { network: true }))
    .mockRejectedValueOnce(Object.assign(new Error('Invalid section'), { status: 400 })));
  queue.reconnect();
  expect((await queue.submit(report)).queued).toBe(true);
  await queue.sync();
  expect(queue.stored.get(report.clientReportId)).toMatchObject({ report, error: 'Invalid section' });
  await queue.sync();
  expect(queue.deliver).toHaveBeenCalledTimes(2);
});

test('leaves direct server errors to the form without creating a duplicate draft', async () => {
  const queue = setup(jest.fn().mockRejectedValue(Object.assign(new Error('Try again'), { status: 503 })));
  queue.reconnect();
  await expect(queue.submit(report)).rejects.toThrow('Try again');
  expect(queue.stored.size).toBe(0);
});
