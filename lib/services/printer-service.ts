import html2canvas from 'html2canvas';

export interface PrintData {
  storeName: string;
  address: string;
  phone: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  discount: number;
  total: number;
  cash: number;
  change: number;
  receiptNo: string;
  date: string;
  time: string;
  cashier: string;
}

class PrinterService {
  private defaultPrinter: string | null = null;
  private isConnected: boolean = false;
  private connectionCheckInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Only initialize in browser environment
    if (typeof window !== 'undefined') {
      this.initializePrinter();
    }
  }

  private async initializePrinter() {
    try {
      await this.detectAndSetDefaultPrinter();
      this.startConnectionMonitoring();
    } catch (error) {
      console.error('Failed to initialize printer:', error);
    }
  }

  private startConnectionMonitoring() {
    // Only in browser environment
    if (typeof window === 'undefined') return;
    
    // Check printer connection every 30 seconds
    this.connectionCheckInterval = setInterval(async () => {
      try {
        await this.checkPrinterStatus();
      } catch (error) {
        console.error('Error monitoring printer status:', error);
      }
    }, 30000);
  }

  private async detectAndSetDefaultPrinter() {
    try {
      const printers = await this.getAvailablePrinters();
      const defaultPrinter = printers.find(p => p.isDefault);
      
      if (defaultPrinter) {
        this.defaultPrinter = defaultPrinter.name;
        this.isConnected = true;
        console.log(`Default printer set to: ${this.defaultPrinter}`);
      } else if (printers.length > 0) {
        this.defaultPrinter = printers[0].name;
        this.isConnected = true;
        console.log(`Using first available printer: ${this.defaultPrinter}`);
      } else {
        throw new Error('No printers found');
      }
    } catch (error) {
      console.error('Error detecting printers:', error);
      this.isConnected = false;
      throw error;
    }
  }

  async getAvailablePrinters(): Promise<{name: string, isDefault: boolean}[]> {
    try {
      const response = await fetch('/api/print/printers', {
        method: 'GET',
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch printers');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting printers:', error);
      // Fallback to browser's print API
      if (typeof window !== 'undefined' && 'print' in window) {
        return [{ name: 'Browser Print Dialog', isDefault: true }];
      }
      throw error;
    }
  }

  private async checkPrinterStatus(): Promise<boolean> {
    try {
      // If we're in a browser, we can't check printer status directly
      if (typeof window !== 'undefined') {
        this.isConnected = true;
        return true;
      }

      const response = await fetch('/api/print/status', {
        method: 'GET',
      });
      
      if (!response.ok) {
        throw new Error('Failed to check printer status');
      }
      
      const data = await response.json();
      this.isConnected = data.isConnected;
      return this.isConnected;
    } catch (error) {
      console.error('Error checking printer status:', error);
      this.isConnected = false;
      return false;
    }
  }

  async getPrinterStatus() {
    return {
      isConnected: this.isConnected,
      defaultPrinter: this.defaultPrinter,
    };
  }

  async printReceipt(data: PrintData): Promise<{ success: boolean; message: string }> {
    try {
      // Check if we have a printer connection
      const isConnected = await this.checkPrinterStatus();
      
      if (!isConnected) {
        // Fallback to PDF download
        return this.downloadReceiptAsPDF(data);
      }

      // Try to print using the default printer
      const response = await fetch('/api/print', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          printer: this.defaultPrinter,
          paperSize: '80mm',
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to print receipt');
      }

      if (!result.success) {
        throw new Error('Print job was not successful');
      }

      return { success: true, message: 'Receipt printed successfully' };
    } catch (error) {
      console.error('Printing error:', error);
      
      // Fallback to PDF download if direct printing fails
      try {
        return await this.downloadReceiptAsPDF(data);
      } catch (pdfError) {
        console.error('PDF fallback failed:', pdfError);
        throw new Error('Failed to print receipt or save as PDF');
      }
    }
  }

  private async downloadReceiptAsPDF(data: PrintData): Promise<{ success: boolean; message: string }> {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      throw new Error('PDF generation is only available in browser environments');
    }

    let tempDiv: HTMLDivElement | null = null;
    
    try {
      // Create a temporary div to render the receipt
      tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      tempDiv.style.width = '226px'; // 80mm in pixels at 72dpi
      tempDiv.style.padding = '10px';
      tempDiv.style.fontFamily = 'Arial, sans-serif';
      tempDiv.style.fontSize = '12px';
      tempDiv.style.lineHeight = '1.2';
      tempDiv.style.color = '#000';
      tempDiv.style.backgroundColor = '#fff';
      
      // Append to body for rendering
      document.body.appendChild(tempDiv);
      
      // Format date as DD/MM/YYYY
      const formattedDate = new Date().toLocaleDateString('en-GB');
      
      // Build receipt HTML
      tempDiv.innerHTML = `
        <div style="width: 100%; text-align: center;">
          <h2 style="margin: 5px 0; font-size: 16px; font-weight: bold; text-transform: uppercase;">${data.storeName}</h2>
          <p style="margin: 2px 0; font-size: 10px;">${data.address}</p>
          <p style="margin: 2px 0 8px 0; font-size: 10px;">${data.phone}</p>
          
          <div style="border-top: 1px solid #000; margin: 5px 0;"></div>
          
          <div style="text-align: left; margin: 5px 0;">
            <div style="display: flex; justify-content: space-between; margin: 4px 0; font-size: 10px;">
              <span>#${data.receiptNo}</span>
              <span>${formattedDate} ${data.time}</span>
            </div>
            <div style="font-size: 10px; margin-bottom: 5px;">Cashier: ${data.cashier}</div>
            
            <div style="margin: 8px 0;">
              ${data.items.map(item => `
                <div style="display: flex; justify-content: space-between; margin: 2px 0; font-size: 11px;">
                  <span>${item.quantity} x ${item.name}</span>
                  <span>${(item.price).toFixed(2)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          
          <div style="border-top: 1px dashed #000; margin: 8px 0;"></div>
          
          <div style="text-align: right; margin: 5px 0;">
            <div style="display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px;">
              <span>SUBTOTAL:</span>
              <span>${data.subtotal.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px;">
              <span>DISCOUNT:</span>
              <span>${data.discount ? data.discount.toFixed(2) : '0.00'}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 8px 0; font-weight: bold; font-size: 12px;">
              <span>TOTAL:</span>
              <span>${data.total.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 4px 0; font-size: 12px;">
              <span>CASH:</span>
              <span>${data.cash.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 4px 0 10px 0; font-weight: bold; font-size: 12px;">
              <span>CHANGE:</span>
              <span>${data.change.toFixed(2)}</span>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 10px; font-size: 10px; color: #555;">
            <p style="margin: 3px 0;">Thank you for shopping with us!</p>
            <p style="margin: 3px 0;">${new Date().getFullYear()} ${data.storeName}</p>
          </div>
        </div>
      `;

      // Use html2canvas to render the receipt
      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        width: 226,
        windowWidth: 226,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true,
        removeContainer: true
      });
      
      // Create a new window with the image for printing
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        throw new Error('Failed to open print window. Please allow pop-ups for this site.');
      }

      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt ${data.receiptNo}</title>
            <style>
              body { margin: 0; padding: 10px; }
              img { width: 100%; height: auto; }
              @media print {
                @page { margin: 0; size: 80mm auto; }
                body { margin: 0; }
              }
            </style>
          </head>
          <body>
            <img src="${canvas.toDataURL('image/png')}" alt="Receipt">
            <script>
              window.onload = function() {
                window.print();
                setTimeout(function() {
                  window.close();
                }, 500);
              };
            </script>
          </body>
        </html>
      `);
      
      printWindow.document.close();

      return { 
        success: true, 
        message: 'Receipt opened for printing' 
      };
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error('Failed to generate printable receipt');
    } finally {
      // Clean up the temporary div if it exists
      if (tempDiv && tempDiv.parentNode === document.body) {
        document.body.removeChild(tempDiv);
      }
    }
  }

  // Alternative method using browser print API directly
  async printReceiptDirect(data: PrintData): Promise<{ success: boolean; message: string }> {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      throw new Error('Direct printing is only available in browser environments');
    }

    let tempDiv: HTMLDivElement | null = null;
    
    try {
      // Create a temporary div to render the receipt
      tempDiv = document.createElement('div');
      tempDiv.id = 'receipt-to-print';
      tempDiv.style.width = '80mm';
      tempDiv.style.minHeight = '100%';
      tempDiv.style.padding = '10px';
      tempDiv.style.fontFamily = "'Courier New', monospace";
      tempDiv.style.fontSize = '12px';
      tempDiv.style.lineHeight = '1.2';
      tempDiv.style.color = '#000';
      tempDiv.style.backgroundColor = '#fff';
      tempDiv.style.boxSizing = 'border-box';
      
      // Build receipt content
      tempDiv.innerHTML = this.generateReceiptHTML(data);
      
      // Append to body for printing
      document.body.appendChild(tempDiv);
      
      // Print the receipt
      window.print();
      
      return { 
        success: true, 
        message: 'Receipt printed successfully' 
      };
    } catch (error) {
      console.error('Direct printing error:', error);
      throw new Error('Failed to print receipt directly');
    } finally {
      // Clean up the temporary div if it exists
      if (tempDiv && tempDiv.parentNode === document.body) {
        document.body.removeChild(tempDiv);
      }
    }
  }

  private generateReceiptHTML(data: PrintData): string {
    const formattedDate = new Date().toLocaleDateString('en-GB');
    
    return `
      <div style="width: 100%; text-align: center; white-space: nowrap;">
        <div style="text-align: center; margin-bottom: 10px;">
          <div style="font-weight: bold; font-size: 16px; margin-bottom: 5px;">${data.storeName}</div>
          <div style="font-size: 10px;">${data.address}</div>
          <div style="font-size: 10px; margin-bottom: 10px;">${data.phone}</div>
        </div>
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        
        <div style="text-align: left; margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 5px;">
            <span>Receipt #: ${data.receiptNo}</span>
            <span>${formattedDate} ${data.time}</span>
          </div>
          <div style="font-size: 10px; margin-bottom: 10px;">Cashier: ${data.cashier}</div>
          
          <div style="margin: 10px 0;">
            ${data.items.map(item => `
              <div style="display: flex; justify-content: space-between; margin: 3px 0; font-size: 11px;">
                <span>${item.quantity} x ${item.name}</span>
                <span>${item.price.toFixed(2)}</span>
              </div>
            `).join('')}
          </div>
        </div>
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        
        <div style="text-align: right; margin-bottom: 10px;">
          <div style="display: flex; justify-content: space-between; margin: 5px 0; font-size: 12px;">
            <span>SUBTOTAL:</span>
            <span>${data.subtotal.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 5px 0; font-size: 12px;">
            <span>DISCOUNT:</span>
            <span>${data.discount ? data.discount.toFixed(2) : '0.00'}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 8px 0; font-weight: bold; font-size: 14px;">
            <span>TOTAL:</span>
            <span>${data.total.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 5px 0; font-size: 12px;">
            <span>CASH:</span>
            <span>${data.cash.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin: 8px 0; font-weight: bold; font-size: 14px;">
            <span>CHANGE:</span>
            <span>${data.change.toFixed(2)}</span>
          </div>
        </div>
        
        <div style="border-top: 1px dashed #000; margin: 10px 0;"></div>
        
        <div style="text-align: center; font-size: 10px; color: #555; margin-top: 15px;">
          <div style="margin: 5px 0;">Thank you for shopping with us!</div>
          <div style="margin: 5px 0;">${new Date().getFullYear()} ${data.storeName}</div>
        </div>
      </div>
    `;
  }

  // Clean up resources
  destroy() {
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
      this.connectionCheckInterval = null;
    }
  }
}

export const printerService = new PrinterService();