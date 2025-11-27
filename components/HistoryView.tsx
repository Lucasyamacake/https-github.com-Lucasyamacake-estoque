import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../services/firebase';
import { collection, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';
import { HistoryLog } from '../types';

type ViewMode = 'list' | 'grouped';
type FilterRange = 'month' | 'week';

interface GroupedLog {
    itemName: string;
    logs: { date: string; day: number; changes: { acao: string; usuario: string }[] }[];
}

const HistoryView: React.FC = () => {
    const [logs, setLogs] = useState<HistoryLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<ViewMode>('list');
    const [filterRange, setFilterRange] = useState<FilterRange>('month');

    useEffect(() => {
        setLoading(true);
        const q = query(collection(db, 'historico'), orderBy('timestamp', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const historyLogs: HistoryLog[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HistoryLog));
            setLogs(historyLogs);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredLogs = useMemo(() => {
        const now = new Date();
        let startDate: Date;
        let endDate: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

        if (filterRange === 'week') {
            // Get Monday of current week
            const day = now.getDay() || 7; // Get current day number, converting Sun(0) to 7
            if (day !== 1) now.setHours(-24 * (day - 1));
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        } else {
            // Start of Month
            startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
            // End of Month
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        }

        return logs.filter(log => {
            if (!log.timestamp) return false;
            const logDate = log.timestamp.toDate();
            return logDate >= startDate && logDate <= endDate;
        });
    }, [logs, filterRange]);

    const groupedLogs = useMemo<GroupedLog[]>(() => {
        if (viewMode !== 'grouped') return [];
        
        const groupedByItem = filteredLogs.reduce((acc, log) => {
            const day = log.timestamp.toDate().getDate();
            const dateStr = log.timestamp.toDate().toLocaleDateString('pt-BR');
            
            if (!acc[log.itemNome]) {
                acc[log.itemNome] = {};
            }
            if (!acc[log.itemNome][day]) {
                acc[log.itemNome][day] = { date: dateStr, day, changes: [] };
            }
            acc[log.itemNome][day].changes.push({ acao: log.acao, usuario: log.usuario });
            
            return acc;
        }, {} as Record<string, Record<number, { date: string; day: number; changes: { acao: string; usuario: string }[] }>>);
        
        return Object.entries(groupedByItem).map(([itemName, dayLogs]) => ({
            itemName,
            logs: Object.values(dayLogs).sort((a,b) => a.day - b.day)
        })).sort((a, b) => a.itemName.localeCompare(b.itemName));

    }, [filteredLogs, viewMode]);

    return (
        <div>
            <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
                <h2 className="text-xl font-semibold text-gray-800">Histórico de Alterações</h2>
                <div className="flex flex-col sm:flex-row gap-4">
                     <select 
                        value={filterRange}
                        onChange={(e) => setFilterRange(e.target.value as FilterRange)}
                        className="p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                    >
                        <option value="month">Este Mês</option>
                        <option value="week">Esta Semana</option>
                    </select>

                    <div className="flex space-x-1 bg-gray-200 p-1 rounded-lg self-center sm:self-auto">
                        <button onClick={() => setViewMode('list')} className={`px-3 py-1 text-sm font-medium rounded-md ${viewMode === 'list' ? 'bg-white shadow text-indigo-600' : 'text-gray-600'}`}>Lista</button>
                        <button onClick={() => setViewMode('grouped')} className={`px-3 py-1 text-sm font-medium rounded-md ${viewMode === 'grouped' ? 'bg-white shadow text-indigo-600' : 'text-gray-600'}`}>Agrupado</button>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-10">Carregando histórico...</div>
            ) : viewMode === 'list' ? (
                <div className="space-y-3">
                    {filteredLogs.length === 0 ? <div className="text-center text-gray-500">Nenhum registro no período selecionado.</div> : null}
                    {filteredLogs.map(log => <HistoryListItem key={log.id} log={log} />)}
                </div>
            ) : (
                <GroupedHistoryTable logs={groupedLogs} range={filterRange} />
            )}
        </div>
    );
};

const HistoryListItem: React.FC<{log: HistoryLog}> = ({ log }) => {
    const { acao, itemNome, categoria, timestamp, usuario } = log;
    const dataFormatada = timestamp ? timestamp.toDate().toLocaleString('pt-BR') : 'Data inválida';

    let acaoClasse = "text-gray-700";
    let acaoIcone = "ellipse-outline";

    if (acao === "Criação") { acaoClasse = "text-green-600"; acaoIcone = "add-circle-outline"; } 
    else if (acao === "Exclusão") { acaoClasse = "text-red-600"; acaoIcone = "remove-circle-outline"; } 
    else if (acao.startsWith("+")) { acaoClasse = "text-green-600"; acaoIcone = "arrow-up-circle-outline"; } 
    else if (acao.startsWith("-")) { acaoClasse = "text-red-600"; acaoIcone = "arrow-down-circle-outline"; }

    return (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center space-x-4">
            <ion-icon name={acaoIcone} className={`text-2xl ${acaoClasse}`}></ion-icon>
            <div className="flex-1">
                <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-800">{itemNome}</span>
                    <span className={`text-sm font-medium ${acaoClasse}`}>{acao}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-gray-500 mt-1">
                    <span><span className={`categoria-label categoria-${categoria}`}>{categoria}</span> por {usuario}</span>
                    <span>{dataFormatada}</span>
                </div>
            </div>
        </div>
    );
};

const GroupedHistoryTable: React.FC<{ logs: GroupedLog[], range: string }> = ({ logs, range }) => {
    if(logs.length === 0) {
        return <div className="bg-white p-6 rounded-lg text-center text-gray-500">Nenhum registro encontrado para {range === 'week' ? 'esta semana' : 'este mês'}.</div>;
    }
    return (
         <div className="bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alterações</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {logs.map((group, index) => (
                        <React.Fragment key={index}>
                            {group.logs.map((dayLog, dayIndex) => (
                                <tr key={`${index}-${dayIndex}`} className="hover:bg-gray-50">
                                    {dayIndex === 0 && (
                                        <td rowSpan={group.logs.length} className="px-6 py-4 align-top font-semibold text-gray-900 border-r">{group.itemName}</td>
                                    )}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{dayLog.date}</td>
                                    <td className="px-6 py-4 text-sm">
                                        {dayLog.changes.map((change, changeIndex) => (
                                            <div key={changeIndex} className="flex justify-between items-center">
                                                <span className={change.acao.startsWith('+') ? 'text-green-600' : change.acao.startsWith('-') ? 'text-red-600' : 'text-gray-800'}>
                                                    {change.acao}
                                                </span>
                                                <span className="text-gray-500 text-xs">({change.usuario})</span>
                                            </div>
                                        ))}
                                    </td>
                                </tr>
                            ))}
                        </React.Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default HistoryView;