import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConnectionStatusChip } from './connection-status-chip';

describe('ConnectionStatusChip', () => {
    it.each([
        ['awaiting_authorization', 'aguardando autorização'],
        ['active', 'ativo'],
        ['needs_attention', 'precisa de atenção'],
        ['expired', 'autorização vencida'],
        ['revoked', 'acesso revogado'],
        ['paused', 'pausado'],
        ['unexpected_future_state', 'desconhecido']
    ] as const)('renderiza %s como %s sem quebrar', (status, label) => {
        render(<ConnectionStatusChip status={status} />);

        expect(screen.getByText(label)).toBeInTheDocument();
    });
});
