export interface AccountInfoResponse {
    id: string;
    name: string;
    number: string | null;
    alias?: string | null;
    type: string;
    profit?: number | null; // savings only, from recorded interest
    importer: string;
    active: boolean;
    bankName: string;
    bankUrl: string | null;
    hidden: boolean;
    openedAt: string;
}

export interface AccountTransactionResponse {
    balance: number;
    comment?: string;
    currency: string;
    date: string;
    details?: string;
    id: string;
    operation: number;
    title: string;
}