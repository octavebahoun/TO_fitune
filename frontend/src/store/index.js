import { create } from 'zustand'

export const useAppStore = create((set, get) => ({
  // Nav
  navCollapsed: false,
  toggleNav: () => set(s => ({ navCollapsed: !s.navCollapsed })),

  // Active session
  activeSession: null,
  setActiveSession: (session) => set({ activeSession: session }),

  // Domains & Models cache
  domains: [],
  models: [],
  setDomains: (domains) => set({ domains }),
  setModels: (models) => set({ models }),

  // Providers status
  providersStatus: {},
  setProvidersStatus: (status) => set({ providersStatus: status }),

  // Active generation polling
  pollingGenerations: new Set(),
  addPolling: (id) => set(s => ({ pollingGenerations: new Set([...s.pollingGenerations, id]) })),
  removePolling: (id) => set(s => {
    const next = new Set(s.pollingGenerations)
    next.delete(id)
    return { pollingGenerations: next }
  }),

  // Toast notifications
  toasts: [],
  addToast: (msg, type = 'info') => {
    const id = Date.now()
    set(s => ({ toasts: [...s.toasts, { id, msg, type }] }))
    setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), 3500)
  },
  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}))
