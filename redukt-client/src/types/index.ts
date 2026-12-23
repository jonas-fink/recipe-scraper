export interface User {
    id: string;
    name?: string;
    email: string;
    role: 'user' | 'admin';
}

export interface AuthUser {
    id: string;
    name?: string;
    email: string;
    role: 'user' | 'admin';
    hasMcpToken?: boolean; // nur von /auth/me
}
