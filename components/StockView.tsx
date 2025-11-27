import React, { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, onSnapshot, query, orderBy, writeBatch, doc, addDoc, serverTimestamp, deleteDoc, updateDoc } from 'firebase/firestore';
import { StockItem, Categoria, CartItem } from '../types';
import { User, CATEGORIES, DAYS_OPTIONS } from '../constants';

interface ItemCardProps {
    item: StockItem;
    onUpdateCart: (item: StockItem, change: number) => void;
    onEdit: (item: StockItem) => void;
    onDelete: (item: StockItem) => void | Promise<void>;
    mode: 'daily' | 'all';
}

const ItemCard: React.FC<ItemCardProps> = ({ item, onUpdateCart, onEdit, onDelete, mode }) => {
    const getEstoqueStatus = (qtd: number, min: number) => {
        const limiteAmarelo = min * 1.5;
        if (qtd <= min) return 'text-red-600 font-bold';
        if (qtd > min && qtd <= limiteAmarelo) return 'text-amber-600 font-bold';
        return 'text-green-600 font-bold';
    };

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200 p-4 flex flex-col justify-between space-y-4">
            <div>
                <div className="flex justify-between items-start">
                    <div>
                        <p className="font-bold text-gray-800 text-lg">{item.nome}</p>
                        <span className={`categoria-label categoria-${item.categoria}`}>{item.categoria}</span>
                    </div>
                    <div className="text-right">
                        <p className={`text-2xl ${getEstoqueStatus(item.quantidade, item.min)}`}>{item.quantidade}</p>
                        <p className="text-xs text-gray-500">min: {item.min}</p>
                    </div>
                </div>
                {item.daysOfWeek && item.daysOfWeek.length > 0 && item.daysOfWeek.length < 6 && (
                   <div className="mt-2 text-xs text-gray-400 flex flex-wrap gap-1">
                        {item.daysOfWeek.sort().map(d => DAYS_OPTIONS.find(opt => opt.value === d)?.label).join(', ')}
                   </div>
                )}
            </div>
            <div className="space-y-3 pt-3 border-t">
                <p className="text-sm font-medium text-gray-600 text-center">Ajustar Quantidade</p>
                <div className="grid grid-cols-3 gap-2">
                     <button onClick={() => onUpdateCart(item, -1)} className="py-2 px-2 text-lg font-bold bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-all duration-200 transform hover:scale-105">-1</button>
                    <button onClick={() => onUpdateCart(item, 1)} className="py-2 px-2 text-lg font-bold bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-all duration-200 transform hover:scale-105">+1</button>
                    <button onClick={() => onUpdateCart(item, 10)} className="py-2 px-2 text-lg font-bold bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-all duration-200 transform hover:scale-105">+10</button>
                </div>
            </div>
            {mode === 'all' && (
                <div className="flex justify-end space-x-2 pt-3 border-t">
                    <button onClick={() => onEdit(item)} className="p-2 text-gray-500 hover:text-indigo-600 rounded-md transition-colors flex items-center gap-1">
                        <ion-icon name="create-outline" className="text-xl"></ion-icon>
                    </button>
                    <button onClick={() => onDelete(item)} className="p-2 text-gray-500 hover:text-red-600 rounded-md transition-colors flex items-center gap-1">
                        <ion-icon name="trash-outline" className="text-xl"></ion-icon>
                    </button>
                </div>
            )}
        </div>
    );
};

interface StockViewProps {
    user: User;
    cart: CartItem[];
    onUpdateCart: (item: StockItem, change: number) => void;
    onClearCart: () => void;
    mode: 'daily' | 'all';
}

const StockView: React.FC<StockViewProps> = ({ user, cart, onUpdateCart, onClearCart, mode }) => {
    const [estoque, setEstoque] = useState<StockItem[]>([]);
    const [filtroCategoria, setFiltroCategoria] = useState<Categoria>('todos');
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<StockItem | null>(null);
    const [formData, setFormData] = useState({
        nome: '',
        quantidade: 0,
        min: 0,
        categoria: 'outros' as Categoria,
        daysOfWeek: [1, 2, 3, 4, 5, 6] // Default Mon-Sat
    });

    useEffect(() => {
        setLoading(true);
        const q = query(collection(db, 'estoque'), orderBy('nome'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const items: StockItem[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockItem));
            setEstoque(items);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleConfirmCart = async () => {
        if (cart.length === 0) return;
        setIsSubmitting(true);
        const batch = writeBatch(db);
        const historicoPromises: Promise<any>[] = [];

        cart.forEach(cartItem => {
            const itemRef = doc(db, 'estoque', cartItem.id);
            const newQty = cartItem.originalQty + cartItem.change;
            batch.update(itemRef, { quantidade: newQty });
            
            const acao = cartItem.change > 0 ? `+${cartItem.change}` : `${cartItem.change}`;
            const historicoRef = collection(db, 'historico');
            historicoPromises.push(addDoc(historicoRef, {
                acao,
                itemId: cartItem.id,
                itemNome: cartItem.nome,
                categoria: estoque.find(i => i.id === cartItem.id)?.categoria || 'outros',
                detalhes: `Ajuste de ${acao}. Estoque foi de ${cartItem.originalQty} para ${newQty}.`,
                timestamp: serverTimestamp(),
                usuario: user.username,
            }));
        });

        try {
            await batch.commit();
            await Promise.all(historicoPromises);
            onClearCart();
        } catch (error) {
            console.error("Erro ao confirmar mudanças: ", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- Modal Logic ---

    const openAddModal = () => {
        setEditingItem(null);
        setFormData({ nome: '', quantidade: 0, min: 0, categoria: 'outros', daysOfWeek: [1, 2, 3, 4, 5, 6] });
        setIsModalOpen(true);
    };

    const openEditModal = (item: StockItem) => {
        setEditingItem(item);
        setFormData({
            nome: item.nome,
            quantidade: item.quantidade,
            min: item.min,
            categoria: item.categoria,
            daysOfWeek: item.daysOfWeek || [1, 2, 3, 4, 5, 6]
        });
        setIsModalOpen(true);
    };

    const closeModal = () => setIsModalOpen(false);

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            if (editingItem) {
                // Update
                const itemRef = doc(db, 'estoque', editingItem.id);
                await updateDoc(itemRef, {
                    nome: formData.nome,
                    quantidade: Number(formData.quantidade),
                    min: Number(formData.min),
                    categoria: formData.categoria,
                    daysOfWeek: formData.daysOfWeek
                });
                
                // Add log if qty changed manually via edit (optional, but good practice)
                if (Number(formData.quantidade) !== editingItem.quantidade) {
                     const diff = Number(formData.quantidade) - editingItem.quantidade;
                     const acao = diff > 0 ? `+${diff}` : `${diff}`;
                     await addDoc(collection(db, 'historico'), {
                        acao, itemId: editingItem.id, itemNome: formData.nome, categoria: formData.categoria,
                        detalhes: `Edição manual. De ${editingItem.quantidade} para ${formData.quantidade}.`,
                        timestamp: serverTimestamp(), usuario: user.username
                     });
                }

            } else {
                // Create
                const docRef = await addDoc(collection(db, 'estoque'), {
                    nome: formData.nome,
                    quantidade: Number(formData.quantidade),
                    min: Number(formData.min),
                    categoria: formData.categoria,
                    daysOfWeek: formData.daysOfWeek,
                    criadoEm: serverTimestamp()
                });
                await addDoc(collection(db, 'historico'), {
                    acao: 'Criação', itemId: docRef.id, itemNome: formData.nome, categoria: formData.categoria,
                    detalhes: `Item criado com ${formData.quantidade} un.`, timestamp: serverTimestamp(), usuario: user.username
                });
            }
            closeModal();
        } catch (error) {
            console.error("Erro ao salvar item:", error);
            alert("Erro ao salvar item.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (item: StockItem) => {
        if (!window.confirm(`Tem certeza que deseja excluir "${item.nome}"?`)) return;
        try {
            await deleteDoc(doc(db, 'estoque', item.id));
            await addDoc(collection(db, 'historico'), {
                acao: 'Exclusão', itemId: item.id, itemNome: item.nome, categoria: item.categoria,
                detalhes: `Item excluído.`, timestamp: serverTimestamp(), usuario: user.username
            });
        } catch (error) {
            console.error("Erro ao excluir:", error);
            alert("Erro ao excluir item.");
        }
    };

    const toggleDay = (dayValue: number) => {
        setFormData(prev => {
            if (prev.daysOfWeek.includes(dayValue)) {
                return { ...prev, daysOfWeek: prev.daysOfWeek.filter(d => d !== dayValue) };
            } else {
                return { ...prev, daysOfWeek: [...prev.daysOfWeek, dayValue] };
            }
        });
    };

    // --- Filter Logic ---

    const currentDay = new Date().getDay(); // 0-6

    const itensFiltrados = estoque.filter(item => {
        const categoryMatch = filtroCategoria === 'todos' || item.categoria === filtroCategoria;
        let dayMatch = true;
        
        if (mode === 'daily') {
            // If daysOfWeek is undefined, assume it shows every day (legacy support)
            // Else check if includes today
            dayMatch = !item.daysOfWeek || item.daysOfWeek.includes(currentDay);
        }
        
        return categoryMatch && dayMatch;
    });

    return (
        <div>
            {/* Header controls */}
            <div className="mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200 w-full sm:w-auto flex-1">
                    <label htmlFor="filtro-categoria" className="block text-sm font-medium text-gray-700 mb-1">Filtrar por Categoria:</label>
                    <select 
                        id="filtro-categoria" 
                        value={filtroCategoria}
                        onChange={(e) => setFiltroCategoria(e.target.value as Categoria)}
                        className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                    >
                        <option value="todos">Todas as Categorias</option>
                        {CATEGORIES.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                    </select>
                </div>
                
                {mode === 'all' && (
                    <button 
                        onClick={openAddModal}
                        className="w-full sm:w-auto bg-indigo-600 text-white px-6 py-4 rounded-lg shadow-md hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2 font-medium"
                    >
                        <ion-icon name="add-circle-outline" className="text-xl"></ion-icon>
                        <span>Adicionar Novo Item</span>
                    </button>
                )}
            </div>

            {mode === 'daily' && (
                 <div className="mb-4 text-sm text-gray-500 italic">
                    Exibindo itens programados para hoje ({DAYS_OPTIONS.find(d => d.value === currentDay)?.label || 'Hoje'}).
                 </div>
            )}

            {loading ? (
                <div className="text-center py-10">Carregando estoque...</div>
            ) : itensFiltrados.length === 0 ? (
                <div className="text-center py-10 text-gray-500 bg-white rounded-lg border border-dashed border-gray-300">
                    Nenhum item encontrado para esta visualização.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {itensFiltrados.map(item => (
                        <ItemCard 
                            key={item.id} 
                            item={item} 
                            onUpdateCart={onUpdateCart} 
                            onEdit={openEditModal} 
                            onDelete={handleDelete}
                            mode={mode}
                        />
                    ))}
                </div>
            )}
            
            {/* Cart Bar */}
            {cart.length > 0 && (
                <div className="fixed bottom-0 left-0 right-0 bg-white shadow-2xl p-4 border-t-4 border-indigo-500 z-50">
                    <div className="container mx-auto max-w-7xl flex flex-col md:flex-row justify-between items-center">
                        <div className="mb-4 md:mb-0">
                            <h3 className="font-bold text-lg">Revisar Alterações ({cart.length} itens)</h3>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 max-h-20 overflow-y-auto">
                                {cart.map(item => (
                                    <span key={item.id}>
                                        {item.nome}: <span className={item.change > 0 ? 'text-green-600' : 'text-red-600'}>{item.change > 0 ? `+${item.change}` : item.change}</span>
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div className="flex space-x-3">
                            <button onClick={onClearCart} disabled={isSubmitting} className="px-6 py-2 rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50">Cancelar</button>
                            <button onClick={handleConfirmCart} disabled={isSubmitting} className="px-6 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">
                                {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={closeModal} aria-hidden="true"></div>
                        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                            <form onSubmit={handleFormSubmit}>
                                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                    <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                                        {editingItem ? 'Editar Item' : 'Adicionar Novo Item'}
                                    </h3>
                                    <div className="mt-4 space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Nome do Item</label>
                                            <input type="text" value={formData.nome} onChange={e => setFormData({...formData, nome: e.target.value})} required className="mt-1 w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Qtd. Atual</label>
                                                <input type="number" value={formData.quantidade} onChange={e => setFormData({...formData, quantidade: Number(e.target.value)})} min="0" required className="mt-1 w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Qtd. Mínima</label>
                                                <input type="number" value={formData.min} onChange={e => setFormData({...formData, min: Number(e.target.value)})} min="0" required className="mt-1 w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500" />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Categoria</label>
                                            <select value={formData.categoria} onChange={e => setFormData({...formData, categoria: e.target.value as Categoria})} required className="mt-1 w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500">
                                                {CATEGORIES.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Dias de Exibição (Itens do Dia)</label>
                                            <div className="flex flex-wrap gap-2">
                                                {DAYS_OPTIONS.map(day => (
                                                    <button
                                                        type="button"
                                                        key={day.value}
                                                        onClick={() => toggleDay(day.value)}
                                                        className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                                                            formData.daysOfWeek.includes(day.value)
                                                                ? 'bg-indigo-600 text-white'
                                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                        }`}
                                                    >
                                                        {day.label}
                                                    </button>
                                                ))}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">Selecione os dias em que este item deve aparecer na aba "Itens do Dia".</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                                    <button type="submit" disabled={isSubmitting} className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm">
                                        {isSubmitting ? 'Salvando...' : 'Salvar'}
                                    </button>
                                    <button type="button" onClick={closeModal} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm">
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StockView;