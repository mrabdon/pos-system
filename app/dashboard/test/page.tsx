export default function TestImage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Image Test Page</h1>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="border p-4">
          <h2>With absolute path:</h2>
          <img src="/logo.png" alt="Test 1" className="w-32 h-32 border" />
          <p className="text-sm mt-2">Path: /logo.png</p>
        </div>
        
        <div className="border p-4">
          <h2>With relative path:</h2>
          <img src="./logo.png" alt="Test 2" className="w-32 h-32 border" />
          <p className="text-sm mt-2">Path: ./logo.png</p>
        </div>
        
       
      </div>
    </div>
  )
}