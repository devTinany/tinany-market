'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface Notification {
  id: number
  type: 'stock' | 'sale' | 'info'
  title: string
  message: string
  time: string
  read: boolean
}

interface NotificationContextType {
  notifications: Notification[]
  unreadCount: number
  hasLowStock: boolean
  isRinging: boolean
  markAsRead: (id: number) => void
  markAllAsRead: () => void
  addNotification: (notification: Omit<Notification, 'id' | 'time' | 'read'>) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 1,
      type: 'stock',
      title: 'Estoque Baixo',
      message: 'Leite Integral está com apenas 5 unidades',
      time: '2 min atrás',
      read: false,
    },
    {
      id: 2,
      type: 'sale',
      title: 'Nova Venda',
      message: 'Venda #1234 finalizada - R$ 156,00',
      time: '15 min atrás',
      read: false,
    },
  ])

  const [hasLowStock, setHasLowStock] = useState(false)
  const [isRinging, setIsRinging] = useState(false)

  const unreadCount = notifications.filter((n) => !n.read).length

  // verifica se há estoque baixo
  useEffect(() => {
    const lowStockItems = notifications.filter((n) => n.type === 'stock')
    setHasLowStock(lowStockItems.length > 0)
  }, [notifications])

  const markAsRead = (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const addNotification = (notification: Omit<Notification, 'id' | 'time' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now(),
      time: 'Agora mesmo',
      read: false,
    }
    setNotifications((prev) => [newNotification, ...prev])
  }

  // o sino toca a cada minuto se houver estoque baixo
  useEffect(() => {
    const triggerRing = () => {
      if (hasLowStock) {
        setIsRinging(true)
        setTimeout(() => setIsRinging(false), 2500)
      }
    }

    if (hasLowStock) {
      triggerRing()
    }

    const interval = setInterval(triggerRing, 1 * 60 * 1000)

    return () => clearInterval(interval)
  }, [hasLowStock])

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        hasLowStock,
        isRinging,
        markAsRead,
        markAllAsRead,
        addNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications deve ser usado dentro de NotificationProvider')
  }
  return context
}