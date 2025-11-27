
import React, { useState, useCallback, useEffect } from 'react';
import Login from './components/Login';
import MainApp from './components/MainApp';
import { User, USERS } from './constants';

const STORAGE_KEY = 'estoque_user_session';

const App: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Verificar se existe usuário salvo ao carregar
    useEffect(() => {
        const savedUserJson = localStorage.getItem(STORAGE_KEY);
        if (savedUserJson) {
            try {
                const savedUser = JSON.parse(savedUserJson);
                // Valida se o usuário salvo ainda existe na lista de permitidos
                const isValidUser = USERS.some(u => u.username === savedUser.username);
                if (isValidUser) {
                    setUser(savedUser);
                }
            } catch (e) {
                console.error("Erro ao recuperar sessão", e);
                localStorage.removeItem(STORAGE_KEY);
            }
        }
        setIsLoading(false);
    }, []);

    const handleLogin = useCallback((username: string, pass: string, remember: boolean): boolean => {
        const foundUser = USERS.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === pass);
        if (foundUser) {
            setUser(foundUser);
            if (remember) {
                // Salva apenas o username e password (em app real, usaria token)
                localStorage.setItem(STORAGE_KEY, JSON.stringify(foundUser));
            }
            return true;
        }
        return false;
    }, []);

    const handleLogout = useCallback(() => {
        setUser(null);
        localStorage.removeItem(STORAGE_KEY);
    }, []);

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-100">Carregando...</div>;
    }

    if (!user) {
        return <Login onLogin={handleLogin} />;
    }

    return <MainApp user={user} onLogout={handleLogout} />;
};

export default App;
