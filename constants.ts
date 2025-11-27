
import { Categoria } from './types';

export interface User {
    username: string;
    password?: string;
}

export const USERS: User[] = [
    { username: 'Lucas', password: '2473' },
    { username: 'Fran', password: '2309' },
    { username: 'Clau', password: '1173' },
    { username: 'Nilton', password: '4142' },
];

export const CATEGORIES: { value: Categoria, label: string }[] = [
    { value: 'secos', label: 'Secos' },
    { value: 'congelados', label: 'Congelados' },
    { value: 'bebidas', label: 'Bebidas' },
    { value: 'material-de-limpeza', label: 'Material de Limpeza' },
    { value: 'outros', label: 'Outros' },
];

export const DAYS_OPTIONS = [
    { value: 1, label: 'Seg' },
    { value: 2, label: 'Ter' },
    { value: 3, label: 'Qua' },
    { value: 4, label: 'Qui' },
    { value: 5, label: 'Sex' },
    { value: 6, label: 'Sáb' },
];
