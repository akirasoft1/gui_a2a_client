
import { A2AClient } from '@a2a-js/sdk/client';

test('A2A Client should be a constructor', () => {
    expect(typeof A2AClient).toBe('function');
});

test('A2A Client should have fromCardUrl static method', () => {
    expect(typeof A2AClient.fromCardUrl).toBe('function');
});
