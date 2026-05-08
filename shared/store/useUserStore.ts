import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
    id: string
    email: string
    name?: string
    tenantId?: string
    isSuperAdmin?: boolean
    userTenants?: Array<{
        id: string
        userId: string
        tenantId: string
        roleId: string
        tenant: {
            id: string
            name: string
            email: string
            subdomain?: string
        }
    }>
}

interface AuthState {
    user: User | null
    accessToken: string | null
    refreshToken: string | null
    setAuth: (user: User, accessToken: string, refreshToken: string) => void
    clearAuth: () => void
}

export const useUserStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            accessToken: null,
            refreshToken: null,
            setAuth: (user, accessToken, refreshToken) =>
                set({ user, accessToken, refreshToken }),
            clearAuth: () => {
                set({ user: null, accessToken: null, refreshToken: null })
                localStorage.removeItem('user')
                localStorage.removeItem('accessToken')
                localStorage.removeItem('refreshToken')
                localStorage.removeItem("fromEdit")
            },
        }),
        {
            name: 'auth-storage',
            partialize: (state) => ({
                user: state.user,
                accessToken: state.accessToken,
                refreshToken: state.refreshToken,
            }),
        }
    )
)
