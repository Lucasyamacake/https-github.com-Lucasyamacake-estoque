import { Timestamp } from 'firebase/firestore';
import React from 'react';

export type Categoria = 'secos' | 'congelados' | 'bebidas' | 'material-de-limpeza' | 'outros' | 'todos';

export interface StockItem {
    id: string;
    nome: string;
    quantidade: number;
    min: number;
    categoria: Categoria;
    daysOfWeek?: number[]; // 1=Mon, ..., 6=Sat
    criadoEm?: Timestamp;
}

export interface HistoryLog {
    id: string;
    acao: string;
    itemId: string;
    itemNome: string;
    categoria: Categoria;
    detalhes: string;
    timestamp: Timestamp;
    usuario: string;
}

export interface CartItem {
    id: string;
    nome: string;
    change: number;
    originalQty: number;
}

declare global {
    namespace JSX {
        interface IntrinsicElements {
            'ion-icon': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
                name?: string;
                src?: string;
                size?: string;
                [key: string]: any;
            };
        }
    }
}
