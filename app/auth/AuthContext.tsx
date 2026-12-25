"use client";

import { isStaff } from "@/lib/auth/staffLevel";
import React, {
	createContext,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useRouter } from "next/navigation";
import { afterLoginPath } from "@/lib/auth/afterLogin";
import * as authApi from "./api";

type Me = authApi.Me;

type AuthContextValue = {
	user: Me | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	login: (email: string, password: string, turnstileToken: string) => Promise<void>;
	logout: () => Promise<void>;
	refresh: () => Promise<void>;
	authFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<Me | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isAuthenticated, setIsAuthenticated] = useState(false);

	const router = useRouter();

	// Carrega os dados do usuário se o token for válido
	async function loadMe() {
		try {
			const me = await authApi.me();
			setUser(me);
			setIsAuthenticated(true);
		} catch (error) {
			setUser(null);
			setIsAuthenticated(false);
			authApi.clearTokens();
			throw error; // Repassa o erro para quem chamou
		}
	}

	// Tenta reautenticar o usuário ao carregar a página (F5)
	useEffect(() => {
		let isMounted = true;
		const initializeAuth = async () => {
			setIsLoading(true);
			try {
				await loadMe();
			} catch {
				console.log("Sessão expirada ou sem token.");
			} finally {
				if (isMounted) setIsLoading(false);
			}
		};

		initializeAuth();

		// Escutar evento de token expirado pra forçar logout global
		const handleUnauthorized = () => {
			setUser(null);
			setIsAuthenticated(false);
			authApi.clearTokens();
			// Não forçamos o rounter.replace aqui porque o AuthGate já vai redirecionar 
			// baseado no setIsAuthenticated(false). Mas podíamos se fosse necessário.
		};
		window.addEventListener("auth:unauthorized", handleUnauthorized);

		return () => {
			isMounted = false;
			window.removeEventListener("auth:unauthorized", handleUnauthorized);
		};
	}, []);
	// Equipa (permissão "dashboard.access") entra no painel; clientes vão para o site.
	function isAdmin(me: Me) {
		return isStaff(me);
	}

	async function login(email: string, password: string, turnstileToken: string) {
		setIsLoading(true);
		try {
			await authApi.login(email, password, turnstileToken);
			const me = await authApi.me(); // ou loadMe() mas devolvendo o me
			setUser(me);
			setIsAuthenticated(true);

			// ✅ redireciona conforme o tipo de login
			if (isAdmin(me)) {
				router.replace("/dashboard"); // admin dashboard
			} else {
				router.replace(afterLoginPath("/")); // não-admin → front
			}
		} finally {
			setIsLoading(false);
		}
	}

	async function refresh() {
		setIsLoading(true);
		try {
			const ok = await authApi.refreshTokens();
			if (!ok) throw new Error("Falha no refresh");
			await loadMe();
		} finally {
			setIsLoading(false);
		}
	}

	async function logout() {
		setIsLoading(true);
		try {
			await authApi.logout();
		} finally {
			setUser(null);
			setIsAuthenticated(false);
			setIsLoading(false);
		}
	}

	async function authFetch(path: string, init: RequestInit = {}) {
		return authApi.authFetch(path, init);
	}

	const value = useMemo(
		() => ({
			user,
			isAuthenticated,
			isLoading,
			login,
			logout,
			refresh,
			authFetch,
		}),
		// As funções só mudam com o estado acima; pô-las aqui refazia o contexto em cada render.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[user, isAuthenticated, isLoading],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
	return ctx;
}
