import {
  BarChart3,
  Building2,
  Calculator,
  FileText,
  Home,
  Package,
  Package2,
  ShoppingCart,
  Users,
  Warehouse,
  DollarSign,
  UserCheck,
  MessageSquareText,
  Store,
  PhilippinePeso,
} from "lucide-react"

type NavigationItem = {
  title: string
  url: string
  icon: any
  roles?: string[]
}

type NavigationGroup = {
  title: string
  items: NavigationItem[]
  roles?: string[]
}

export const navigationConfig = {
  // Main navigation items (visible based on role)
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: Home,
    },
    {
      title: "Point of Sale",
      url: "/dashboard/pos",
      icon: Calculator,
      roles: ["admin", "cashier"], 
    },
  ],
  
  // Secondary navigation groups
  navSecondary: [
    // Inventory Management
    {
      title: "Inventory Management",
      items: [
        {
          title: "Products",
          url: "/dashboard/products",
          icon: Package,
          roles: ["admin", "manager"],
        },
        {
          title: "Inventory",
          url: "/dashboard/inventory",
          icon: Warehouse,
          roles: ["admin", "manager"],
        },
        {
          title: "Categories",
          url: "/dashboard/categories",
          icon: FileText,
          roles: ["admin", "manager"],
        },
      ],
      roles: ["admin", "manager"],
    },
    
    // Sales & Customers
    {
      title: "Sales & Customers",
      items: [
        {
          title: "Sales History",
          url: "/dashboard/sales",
          icon: ShoppingCart,
        },
        {
          title: "Customers",
          url: "/dashboard/customers",
          icon: Users,
          roles: ["admin", "manager"],
        },
        // {
        //   title: "SMS Logs",
        //   url: "/dashboard/sms",
        //   icon: MessageSquareText,
        //   roles: ["admin", "manager"],
        // },
        // {
        //   title: "MENU",
        //   url: "/dashboard/menu",
        //   icon: MessageSquareText,
        //   roles: ["admin", "manager"],
        // },
        // {
        //   title: "TEST",
        //   url: "/dashboard/test",
        //   icon: MessageSquareText,
        //   roles: ["admin", "manager"],
        // },
      ],
    },
    
    // Procurement
    {
      title: "Procurement",
      items: [
        {
          title: "Suppliers",
          url: "/dashboard/suppliers",
          icon: Building2,
          roles: ["admin", "manager"],
        },
      ],
      roles: ["admin", "manager"],
    },
    
    // Analytics & Tools
    {
      title: "Analytics & Tools",
      items: [
        {
          title: "Reports",
          url: "/dashboard/reports",
          icon: BarChart3,
          roles: ["admin", "manager"],
        },
        {
          title: "Profit",
          url: "/dashboard/profit",
          icon: PhilippinePeso,
          roles: ["admin", "manager"],
        },
      ],
      roles: ["admin", "manager"],
    },
    
    // Administration
    {
      title: "Administration",
      items: [
        {
          title: "Employees",
          url: "/dashboard/employees",
          icon: UserCheck,
          roles: ["admin"],
        },
        {
          title: "Store Setting",
          url: "/dashboard/settings/store",
          icon: Store,
          roles: ["admin"],
        },
      ],
      
      roles: ["admin"],
    },
  ],
}

// Helper function to filter navigation items by role
export const filterNavigationByRole = (role: string) => {
  const isAllowed = (itemRoles?: string[]) => {
    if (!itemRoles) return true // No role restriction
    return itemRoles.includes(role)
  }

  const filteredNavMain = navigationConfig.navMain.filter(item => 
    isAllowed(item.roles)
  )

  const filteredNavSecondary = navigationConfig.navSecondary
    .filter(group => isAllowed(group.roles))
    .map(group => ({
      ...group,
      items: group.items.filter(item => isAllowed(item.roles)),
    }))
    .filter(group => group.items.length > 0) 
  return {
    navMain: filteredNavMain,
    navSecondary: filteredNavSecondary,
  }
}
