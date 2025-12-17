'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type Category = {
  _id: string
  name: string
  description?: string
  parentId?: string
  image?: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  productCount?: number // Add product count to category type
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [currentCategory, setCurrentCategory] = useState<Partial<Category> | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    if (searchTerm) {
      const filtered = categories.filter(category =>
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredCategories(filtered)
    } else {
      setFilteredCategories(categories)
    }
  }, [searchTerm, categories])

  const fetchCategories = async () => {
    try {
      setIsLoading(true)
      
      // Fetch categories
      const categoriesResponse = await fetch('/api/categories')
      if (!categoriesResponse.ok) throw new Error('Failed to fetch categories')
      const categoriesData = await categoriesResponse.json()
      const categoriesList = categoriesData.categories || []
      
      // Fetch product counts for each category
      const categoriesWithCounts = await Promise.all(
        categoriesList.map(async (category: Category) => {
          try {
            const productsResponse = await fetch(`/api/products?category=${category._id}`)
            if (productsResponse.ok) {
              const productsData = await productsResponse.json()
              return {
                ...category,
                productCount: productsData.products?.length || 0
              }
            }
            return { ...category, productCount: 0 }
          } catch (error) {
            console.error(`Error fetching products for category ${category.name}:`, error)
            return { ...category, productCount: 0 }
          }
        })
      )
      
      setCategories(categoriesWithCounts)
    } catch (error) {
      console.error('Error fetching categories:', error)
      toast({
        title: 'Error',
        description: 'Failed to load categories',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Alternative: If you have an API endpoint that returns product counts by category
  const fetchCategoriesWithProductCounts = async () => {
    try {
      setIsLoading(true)
      
      // Option 1: Fetch categories and product counts separately
      const [categoriesResponse, productCountsResponse] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/products/count-by-category') // You'll need to create this endpoint
      ])
      
      if (!categoriesResponse.ok) throw new Error('Failed to fetch categories')
      if (!productCountsResponse.ok) throw new Error('Failed to fetch product counts')
      
      const categoriesData = await categoriesResponse.json()
      const productCountsData = await productCountsResponse.json()
      
      // Map product counts to categories
      const categoriesList = categoriesData.categories || []
      const categoriesWithCounts = categoriesList.map((category: Category) => {
        const countData = productCountsData.find((item: any) => item._id === category._id)
        return {
          ...category,
          productCount: countData?.count || 0
        }
      })
      
      setCategories(categoriesWithCounts)
    } catch (error) {
      console.error('Error fetching categories with product counts:', error)
      toast({
        title: 'Error',
        description: 'Failed to load categories',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddCategory = () => {
    setCurrentCategory({
      name: '',
      description: '',
      isActive: true,
      sortOrder: 0,
      productCount: 0
    })
    setIsDialogOpen(true)
  }

  const handleEditCategory = (category: Category) => {
    setCurrentCategory({ ...category })
    setIsDialogOpen(true)
  }

  const handleDeleteClick = (category: Category) => {
    // Check if category has products before allowing deletion
    if (category.productCount && category.productCount > 0) {
      toast({
        title: 'Cannot Delete Category',
        description: `This category has ${category.productCount} product(s). Remove or reassign products before deleting.`,
        variant: 'destructive',
      })
      return
    }
    
    setCurrentCategory(category)
    setIsDeleteDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCategory?.name) return

    setIsSubmitting(true)
    try {
      const method = currentCategory._id ? 'PUT' : 'POST'
      const url = currentCategory._id ? `/api/categories/${currentCategory._id}` : '/api/categories'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...currentCategory,
          updatedAt: new Date().toISOString(),
        }),
      })

      if (!response.ok) throw new Error('Failed to save category')

      toast({
        title: 'Success',
        description: currentCategory._id ? 'Category updated successfully' : 'Category created successfully',
      })
      
      setIsDialogOpen(false)
      fetchCategories()
    } catch (error) {
      console.error('Error saving category:', error)
      toast({
        title: 'Error',
        description: 'Failed to save category',
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!currentCategory?._id) return

    try {
      const response = await fetch(`/api/categories/${currentCategory._id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete category')

      toast({
        title: 'Success',
        description: 'Category deleted successfully',
      })
      
      setIsDeleteDialogOpen(false)
      fetchCategories()
    } catch (error) {
      console.error('Error deleting category:', error)
      toast({
        title: 'Error',
        description: 'Failed to delete category',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-muted-foreground">Manage your product categories</p>
        </div>
        <Button onClick={handleAddCategory}>
          <Plus className="mr-2 h-4 w-4" /> Add Category
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search categories..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Products</TableHead>
                  {/* <TableHead>Sort Order</TableHead> */}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((category) => (
                    <TableRow key={category._id}>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {category.description || 'No description'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={category.isActive ? 'default' : 'secondary'}>
                          {category.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Badge variant="outline" className="mr-2">
                            {category.productCount || 0}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            item{category.productCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </TableCell>
                      {/* <TableCell>{category.sortOrder}</TableCell> */}
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditCategory(category)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`text-destructive hover:text-destructive ${category.productCount && category.productCount > 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={() => handleDeleteClick(category)}
                            // disabled={category.productCount && category.productCount > 0}
                            title={category.productCount && category.productCount > 0 ? 'Cannot delete category with products' : 'Delete category'}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {searchTerm ? 'No matching categories found' : 'No categories found'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Category Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{currentCategory?._id ? 'Edit Category' : 'Add New Category'}</DialogTitle>
              <DialogDescription>
                {currentCategory?._id ? 'Update the category details' : 'Fill in the details for the new category'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  placeholder="Category name"
                  value={currentCategory?.name || ''}
                  onChange={(e) =>
                    setCurrentCategory({ ...currentCategory, name: e.target.value } as Category)
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Category description (optional)"
                  value={currentCategory?.description || ''}
                  onChange={(e) =>
                    setCurrentCategory({ ...currentCategory, description: e.target.value } as Category)
                  }
                />
              </div>

              
              {/* <div className="grid gap-2">
                <Label htmlFor="sortOrder">Sort Order</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={currentCategory?.sortOrder || 0}
                  onChange={(e) =>
                    setCurrentCategory({ ...currentCategory, sortOrder: parseInt(e.target.value) || 0 } as Category)
                  }
                />
              </div> */}
              
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={currentCategory?.isActive !== false}
                  onChange={(e) =>
                    setCurrentCategory({ ...currentCategory, isActive: e.target.checked } as Category)
                  }
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
              {currentCategory?._id && currentCategory?.productCount !== undefined && (
                <div className="text-sm text-muted-foreground">
                  This category contains {currentCategory.productCount} product{currentCategory.productCount !== 1 ? 's' : ''}.
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the category "{currentCategory?.name}"?
              {currentCategory?.productCount && currentCategory.productCount > 0 ? (
                <span className="text-destructive font-medium block mt-1">
                  This category has {currentCategory.productCount} product(s). Deleting it will remove all associated products!
                </span>
              ) : (
                " This action cannot be undone."
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              disabled={currentCategory?.productCount && currentCategory.productCount > 0}
            >
              {currentCategory?.productCount && currentCategory.productCount > 0 ? 'Cannot Delete (Has Products)' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}