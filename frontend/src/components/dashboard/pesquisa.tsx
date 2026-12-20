'use client'

import { useState, useEffect, useRef } from 'react'
import { FiSearch, FiPackage, FiUsers, FiShoppingCart, FiX } from 'react-icons/fi'

interface Product { id: number; name: string; category: string; price: number; stock: number; }
interface Customer { id: number; name: string; email: string; totalSpent: number; }
interface Sale { id: number; customer: string; total: number; time: string; items: number; }

const searchData = {
  products: [
    { id: 1, name: 'Leite Integral', category: 'Laticínios', price: 4.50, stock: 5 },
    { id: 2, name: 'Pão Francês', category: 'Padaria', price: 0.75, stock: 120 },
    { id: 3, name: 'Café Torrado', category: 'Bebidas', price: 12.90, stock: 45 },
  ] as Product[],
  customers: [
    { id: 1, name: 'Maria Silva', email: 'maria@email.com', totalSpent: 1250 },
    { id: 2, name: 'João Santos', email: 'joao@email.com', totalSpent: 890 },
  ] as Customer[],
  sales: [
    { id: 1234, customer: 'Maria Silva', total: 156.00, time: '10:30', items: 8 },
    { id: 1235, customer: 'João Santos', total: 89.50, time: '10:45', items: 5 },
  ] as Sale[],
}

export default function Pesquisa() {
  const [query, setQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [results, setResults] = useState<{ products: Product[]; customers: Customer[]; sales: Sale[] }>({
    products: [],
    customers: [],
    sales: []
  })
  const searchRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (query.trim() === '') {
      setResults({ products: [], customers: [], sales: [] })
      setShowResults(false)
      return
    }

    const lowerQuery = query.toLowerCase()
    setResults({
      products: searchData.products.filter((p) => p.name.toLowerCase().includes(lowerQuery) || p.category.toLowerCase().includes(lowerQuery)),
      customers: searchData.customers.filter((c) => c.name.toLowerCase().includes(lowerQuery) || c.email.toLowerCase().includes(lowerQuery)),
      sales: searchData.sales.filter((s) => s.id.toString().includes(lowerQuery) || s.customer.toLowerCase().includes(lowerQuery)),
    })
    setShowResults(true)
  }, [query])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const hasResults = results.products.length > 0 || results.customers.length > 0 || results.sales.length > 0

  return (
    <div ref={searchRef} className="relative">
      {/* lupa no telemovel */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
        title="Pesquisar"
      >
        <FiSearch size={20} />
      </button>

      {/* campo no telemovel */}
      {mobileOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 md:hidden bg-white rounded-xl shadow-2xl border border-gray-200 z-50 p-3">
          <div className="flex items-center bg-gray-100 rounded-lg px-3 py-2">
            <FiSearch className="text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Pesquisar..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              className="bg-transparent border-none outline-none ml-2 text-sm w-full placeholder-gray-500"
            />
            {query && (
              <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-600 ml-1">
                <FiX size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* campo no computador */}
      <div className="hidden md:flex items-center bg-gray-100 rounded-lg px-3 py-2 focus-within:ring-2 focus-within:ring-dour/30 transition-all">
        <FiSearch className="text-gray-400" size={18} />
        <input
          type="text"
          placeholder="Pesquisar..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim() && setShowResults(true)}
          className="bg-transparent border-none outline-none ml-2 text-sm w-48 lg:w-64 placeholder-gray-500"
        />
        {query && (
          <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-600 ml-1">
            <FiX size={16} />
          </button>
        )}
      </div>

      {/* resultados */}
      {showResults && hasResults && (
        <div className={`absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden max-h-[500px] overflow-y-auto ${mobileOpen ? 'top-full' : 'top-full'}`}>
          {results.products.length > 0 && (
            <div className="border-b border-gray-100">
              <div className="px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-500 uppercase">Produtos</div>
              {results.products.map((p) => (
                <div key={p.id} className="w-full px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-dour/20 flex items-center justify-center text-dour"><FiPackage size={16} /></div>
                  <div className="flex-1"><p className="text-sm font-medium text-gray-800">{p.name}</p><p className="text-xs text-gray-500">{p.category} • Estoque: {p.stock}</p></div>
                  <p className="text-sm font-bold text-gray-800">R$ {p.price.toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
          {results.customers.length > 0 && (
            <div className="border-b border-gray-100">
              <div className="px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-500 uppercase">Clientes</div>
              {results.customers.map((c) => (
                <div key={c.id} className="w-full px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600"><FiUsers size={16} /></div>
                  <div className="flex-1"><p className="text-sm font-medium text-gray-800">{c.name}</p><p className="text-xs text-gray-500">{c.email}</p></div>
                </div>
              ))}
            </div>
          )}
          {results.sales.length > 0 && (
            <div>
              <div className="px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-500 uppercase">Vendas</div>
              {results.sales.map((s) => (
                <div key={s.id} className="w-full px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center text-green-600"><FiShoppingCart size={16} /></div>
                  <div className="flex-1"><p className="text-sm font-medium text-gray-800">Venda #{s.id}</p><p className="text-xs text-gray-500">{s.customer} • {s.time}</p></div>
                  <p className="text-sm font-bold text-gray-800">R$ {s.total.toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {showResults && !hasResults && query.trim() && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 p-8 text-center">
          <FiSearch size={32} className="mx-auto mb-2 text-gray-300" />
          <p className="text-sm text-gray-500">Nenhum resultado encontrado para "{query}"</p>
        </div>
      )}
    </div>
  )
}