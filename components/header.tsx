"use client"

import { Bell, Search, User, ChevronUp, ChevronDown, Zap } from "lucide-react"
import { signOut, useSession } from "next-auth/react"
import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface HeaderProps {
  defaultExpanded?: boolean
  onToggle?: (isExpanded: boolean) => void
  className?: string
}

export function Header({ defaultExpanded = true, onToggle, className = "" }: HeaderProps) {
  const { data: session } = useSession()
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [isAnimating, setIsAnimating] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const headerRef = useRef<HTMLElement>(null)

  // Handle toggle with advanced animation
  const handleToggle = () => {
    setIsAnimating(true)
    const newState = !isExpanded
    setIsExpanded(newState)
    onToggle?.(newState)
    
    setTimeout(() => setIsAnimating(false), 400)
  }

  // Track mouse for dynamic effects
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (headerRef.current) {
        const rect = headerRef.current.getBoundingClientRect()
        setMousePosition({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        })
      }
    }

    if (headerRef.current) {
      headerRef.current.addEventListener('mousemove', handleMouseMove)
      return () => headerRef.current?.removeEventListener('mousemove', handleMouseMove)
    }
  }, [])

  return (
    <header 
      ref={headerRef}
      className={`
        relative border-b bg-white/95 backdrop-blur-xl transition-all duration-500 ease-out overflow-hidden
        ${isExpanded ? 'h-auto' : 'h-14'}
        ${isAnimating ? 'pointer-events-none' : ''}
        ${className}
      `}
      style={{
        background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(59, 130, 246, 0.02), transparent 40%)`
      }}
    >
      {/* Animated Background Elements */}
      <div className="absolute inset-0 opacity-40">
        <div className="absolute top-0 left-1/4 w-64 h-0.5 bg-gradient-to-r from-transparent via-blue-200 to-transparent animate-pulse"></div>
        <div className="absolute bottom-0 right-1/3 w-32 h-0.5 bg-gradient-to-r from-transparent via-indigo-200 to-transparent animate-pulse delay-1000"></div>
      </div>

      {/* Glassmorphism overlay */}
      <div className="absolute inset-0 bg-white/60 backdrop-blur-sm"></div>

      {/* Toggle Button - Enhanced Design */}
      <div className="absolute right-4 top-3 z-30">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleToggle}
          className="
            h-8 w-8 p-0 rounded-full transition-all duration-300 ease-out
            hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50
            hover:scale-110 hover:shadow-lg hover:shadow-blue-100/50
            active:scale-95 border border-gray-200/50
            backdrop-blur-sm bg-white/80
          "
          aria-label={isExpanded ? "Collapse header" : "Expand header"}
        >
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 transition-all duration-300 text-gray-600 group-hover:text-blue-600" />
          ) : (
            <ChevronDown className="h-4 w-4 transition-all duration-300 text-gray-600 group-hover:text-blue-600" />
          )}
        </Button>
      </div>

      {/* Main Header Content */}
      <div 
        className={`
          relative z-20 px-6 py-4 transition-all duration-500 ease-out
          ${isExpanded 
            ? 'opacity-100 translate-y-0 scale-100' 
            : 'opacity-0 -translate-y-6 scale-95 pointer-events-none'
          }
        `}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            {/* Enhanced Sidebar Trigger */}
            <div className="p-1 rounded-lg hover:bg-gray-50/80 transition-all duration-200">
              <SidebarTrigger />
            </div>
            
            {/* Advanced Search Bar */}
            <div className="relative group">
              <div className={`
                relative transition-all duration-300 ease-out
                ${searchFocused ? 'scale-105' : 'scale-100'}
              `}>
                {/* <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 transition-all duration-200 z-10" />
                <Input 
                  placeholder="Search products, customers..." 
                  className={`
                    pl-12 pr-4 w-80 h-11 rounded-xl border-gray-200/60 
                    bg-white/80 backdrop-blur-sm transition-all duration-300 ease-out
                    focus:w-96 focus:bg-white focus:border-blue-300 focus:shadow-lg 
                    focus:shadow-blue-100/30 hover:border-gray-300/80
                    placeholder:text-gray-400
                  `}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                /> */}
                {/* Search highlight effect */}
                <div className={`
                  absolute inset-0 rounded-xl bg-gradient-to-r from-blue-400/20 to-indigo-400/20 
                  transition-opacity duration-300 pointer-events-none
                  ${searchFocused ? 'opacity-100' : 'opacity-0'}
                `}></div>
              </div>
              
              {/* Floating search suggestions preview */}
              {searchFocused && (
                <div className="absolute top-full left-0 mt-2 w-80 bg-white/95 backdrop-blur-xl rounded-xl border border-gray-200/60 shadow-xl shadow-gray-100/50 p-2 animate-in slide-in-from-top-2 duration-200">
                  <div className="text-xs text-gray-500 px-3 py-2">Recent searches</div>
                  <div className="space-y-1">
                    {['Product analytics', 'Customer reports', 'Sales dashboard'].map((item, i) => (
                      <div key={i} className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-50/80 rounded-lg cursor-pointer transition-colors">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
           

            {/* Enhanced User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="
                    flex items-center gap-3 px-4 py-2 h-10 rounded-xl transition-all duration-300 ease-out
                    hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 
                    hover:scale-105 hover:shadow-lg hover:shadow-blue-100/30
                    active:scale-95 group border border-gray-200/50 bg-white/60 backdrop-blur-sm
                  "
                >
                  <div className="relative">
                    <User className="h-5 w-5 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" />
                    <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-green-400 rounded-full border border-white shadow-sm"></div>
                  </div>
                  <span className="text-gray-700 group-hover:text-gray-900 transition-colors duration-200 font-medium">
                    {session?.user?.name}
                  </span>
                  <Zap className="h-3 w-3 text-gray-400 group-hover:text-blue-500 transition-colors duration-200" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent 
                align="end" 
                className="w-56 bg-white/95 backdrop-blur-xl border-gray-200/60 shadow-xl shadow-gray-100/50 rounded-xl p-2"
              >
                <DropdownMenuLabel className="text-gray-700 font-semibold">My Account</DropdownMenuLabel>
                
                <DropdownMenuSeparator className="bg-gray-200/60" />
                <DropdownMenuItem 
                  onClick={() => signOut()}
                  className="rounded-lg hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50 hover:text-red-600 transition-all duration-200"
                >
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Enhanced Collapsed State */}
      {!isExpanded && (
        <div className="absolute inset-0 z-20 flex items-center px-6 py-3 animate-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-4">
            <div className="p-1 rounded-lg bg-white/60 backdrop-blur-sm">
              <SidebarTrigger />
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-gradient-to-b from-blue-400 to-indigo-400 rounded-full"></div>
              <div>
                <div className="text-sm font-semibold text-gray-800">Dashboard</div>
                <div className="text-xs text-gray-500">Workspace</div>
              </div>
            </div>
          </div>
          
          <div className="ml-auto flex items-center gap-4">
           
            
            {/* User indicator */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/60 backdrop-blur-sm rounded-full border border-gray-200/50">
              <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center">
                <span className="text-xs font-semibold text-white">
                  {session?.user?.name?.charAt(0) || 'U'}
                </span>
              </div>
              <span className="text-xs font-medium text-gray-700 max-w-20 truncate">
                {session?.user?.name || 'User'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Progress Indicator */}
      {isAnimating && (
        <div className="absolute bottom-0 left-0 h-0.5 w-full bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 animate-pulse">
          <div className="h-full w-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-pulse"></div>
        </div>
      )}

      {/* Subtle corner accents */}
      <div className="absolute top-0 left-0 w-20 h-20 bg-gradient-to-br from-blue-100/20 to-transparent rounded-full -translate-x-10 -translate-y-10"></div>
      <div className="absolute bottom-0 right-0 w-16 h-16 bg-gradient-to-tl from-indigo-100/20 to-transparent rounded-full translate-x-8 translate-y-8"></div>
    </header>
  )
}