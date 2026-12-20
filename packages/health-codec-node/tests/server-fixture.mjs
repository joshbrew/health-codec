import { defineHealthDevice, healthReady, healthReading, healthAction } from 'health-codec/api';
import { threadId } from 'node:worker_threads';
export function createDevices(context) {
  let pulls = 0,
    observed = 0;
  return {
    sensor: {
      setup: { privateToken: 'never-send' },
      commands: ['inspect'],
      onReading: () => {
        observed++;
      },
      mapRead: (metric, request) => (metric === 'events' ? { ...request, mapped: true } : request),
      device: defineHealthDevice({
        id: 'fixture',
        transport: 'test',
        setup: (input) => healthReady({ token: input.privateToken, method: () => {} }),
        commands: {
          inspect: (request, ctx) => ({ input: request, owner: ctx.source.handleId, threadId }),
          privateControl: () => ({ secret: 'must remain host-only' }),
        },
        getEeg: (request) => {
          if (request?.block) {
            const until = Date.now() + 5000;
            while (Date.now() < until) {
              /* Deliberately noncooperative SDK-like call in the device worker. */
            }
          }
          const samples = new BigInt64Array([9223372036854775800n]);
          const raw = { samples, threadId, owner: context.targetUserId, pulls: ++pulls };
          return healthReading(raw);
        },
        getEvents: async (request) => {
          if (request?.stall) await new Promise(() => {});
          if (request?.delay) await new Promise((r) => setTimeout(r, request.delay));
          return healthReading({ pulls, threadId, observed, mapped: request?.mapped });
        },
        streams: {
          eeg: async function* () {
            while (true) {
              const raw = { samples: new Float32Array([++pulls]), pulls };
              yield healthReading(raw);
            }
          },
        },
      }),
    },
    login: {
      device: defineHealthDevice({
        id: 'login',
        transport: 'cloud',
        setup: () => healthAction({ kind: 'login', authorizationUrl: 'https://example.com/authorize' }),
        completeLogin: () => healthReady({ token: 'private' }),
        getSleep: () => healthReading({ duration: 0 }),
      }),
      mapControl: (op, input) => {
        if (op === 'completeLogin' && input?.code !== 'allowed') throw new Error('private error');
        return undefined;
      },
    },
  };
}
