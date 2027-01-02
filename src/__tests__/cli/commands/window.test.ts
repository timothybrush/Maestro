import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';

vi.mock('../../../cli/services/maestro-client', () => ({ withMaestroClient: vi.fn() }));

import { windowUnreadFilter } from '../../../cli/commands/window';
import { withMaestroClient } from '../../../cli/services/maestro-client';

describe('maestro-cli window unread-filter', () => {
	const sendCommand = vi.fn();
	let log: MockInstance;

	beforeEach(() => {
		vi.clearAllMocks();
		sendCommand.mockResolvedValue({
			success: true,
			unreadFilters: { agents: true, tabs: false },
		});
		vi.mocked(withMaestroClient).mockImplementation(async (run) => run({ sendCommand } as never));
		log = vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(process, 'exit').mockImplementation(() => {
			throw new Error('exit');
		});
	});
	afterEach(() => vi.restoreAllMocks());

	const sent = () => sendCommand.mock.calls[0][0];

	it('reads both filters without sending a write', async () => {
		await windowUnreadFilter(undefined, undefined, {});
		expect(sent()).toEqual({ type: 'window_command', action: 'unread-filter' });
		expect(log.mock.calls.flat()).toEqual(['Unread agents only: on', 'Unread tabs only: off']);
	});

	it('sends an explicit state and reports the resulting filters', async () => {
		await windowUnreadFilter('tabs', 'off', { json: true });
		expect(sent()).toMatchObject({ action: 'unread-filter', filter: 'tabs', enabled: false });
		expect(JSON.parse(log.mock.calls[0][0])).toEqual({
			success: true,
			unreadFilters: { agents: true, tabs: false },
		});
	});

	it.each([
		['groups', 'on'],
		['tabs', undefined],
		['tabs', 'maybe'],
	])('refuses %s %s before contacting the app', async (filter, state) => {
		await expect(windowUnreadFilter(filter, state, {})).rejects.toThrow('exit');
		expect(sendCommand).not.toHaveBeenCalled();
	});
});
