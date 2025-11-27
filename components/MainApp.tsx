
import React, { useState } from 'react';
import StockView from './StockView';
import HistoryView from './HistoryView';
import { User } from '../constants';
import { CartItem, StockItem } from '../types';

interface MainAppProps {
    user: User;
    onLogout: () => void;
}

type Tab = 'dia' | 'todos' | 'historico';

const MainApp: React.FC<MainAppProps> = ({ user, onLogout }) => {
    const [activeTab, setActiveTab] = useState<Tab>('dia');
    const [cart, setCart] = useState<CartItem[]>([]);

    const handleUpdateCart = (item: StockItem, change: number) => {
        setCart(prevCart => {
            const existingItemIndex = prevCart.findIndex(cartItem => cartItem.id === item.id);
            const newCart = [...prevCart];

            if (existingItemIndex > -1) {
                const updatedItem = { ...newCart[existingItemIndex] };
                updatedItem.change += change;
                if (updatedItem.change === 0) {
                    newCart.splice(existingItemIndex, 1);
                } else {
                    newCart[existingItemIndex] = updatedItem;
                }
            } else if (change !== 0) {
                newCart.push({
                    id: item.id,
                    nome: item.nome,
                    change,
                    originalQty: item.quantidade
                });
            }
            return newCart;
        });
    };
    
    const clearCart = () => setCart([]);

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
                <header className="mb-6 flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
                    <h1 className="text-3xl font-bold text-gray-900">Estoque do Restaurante</h1>
                     <div className="flex items-center space-x-4">
                        <span className="text-gray-600">Olá, <span className="font-semibold">{user.username}</span>!</span>
                        <button onClick={onLogout} className="bg-white text-gray-700 px-4 py-2 rounded-lg shadow-sm border border-gray-300 hover:bg-gray-50 transition-colors flex items-center space-x-2">
                            <ion-icon name="log-out-outline"></ion-icon>
                            <span>Sair</span>
                        </button>
                    </div>
                </header>

                <div className="border-b border-gray-200 mb-6">
                    <nav className="-mb-px flex space-x-2 sm:space-x-6 overflow-x-auto">
                        <button
                            onClick={() => setActiveTab('dia')}
                            className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors duration-200 ${
                                activeTab === 'dia'
                                ? 'border-indigo-500 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        >
                            Itens do Dia
                        </button>
                        <button
                            onClick={() => setActiveTab('todos')}
                            className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors duration-200 ${
                                activeTab === 'todos'
                                ? 'border-indigo-500 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        >
                            Gerenciar Estoque (Todos)
                        </button>
                        <button
                            onClick={() => setActiveTab('historico')}
                            className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors duration-200 ${
                                activeTab === 'historico'
                                ? 'border-indigo-500 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        >
                            Histórico
                        </button>
                    </nav>
                </div>

                <main>
                    {activeTab === 'dia' && (
                        <StockView 
                            mode="daily" 
                            user={user} 
                            cart={cart} 
                            onUpdateCart={handleUpdateCart} 
                            onClearCart={clearCart} 
                        />
                    )}
                    {activeTab === 'todos' && (
                        <StockView 
                            mode="all" 
                            user={user} 
                            cart={cart} 
                            onUpdateCart={handleUpdateCart} 
                            onClearCart={clearCart} 
                        />
                    )}
                    {activeTab === 'historico' && <HistoryView />}
                </main>
            </div>
        </div>
    );
};

export default MainApp;
