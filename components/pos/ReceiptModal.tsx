// components/pos/ReceiptModal.tsx
import React, { useRef } from "react";
import { motion } from "framer-motion";
import { Check, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

interface ReceiptData {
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
  customer?: {
    name: string;
    phone: string;
  };
}

interface ReceiptModalProps {
  receiptData: ReceiptData;
  isOpen: boolean;
  onClose: () => void;
  currency: string;
}

export function ReceiptModal({ receiptData, isOpen, onClose, currency }: ReceiptModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (!invoiceRef.current) return;

    const printContent = invoiceRef.current.innerHTML;
    const WinPrint = window.open("", "", "width=400,height=600");

    if (!WinPrint) {
      alert("Please allow pop-ups to print the receipt");
      return;
    }

    WinPrint.document.write(`
      <html>
        <head>
          <title>Receipt - ${receiptData.receiptNo}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;500;700&family=Inter:wght@400;500;600&display=swap');
            
            body { 
              margin: 0; 
              padding: 20px; 
              font-family: 'Roboto Mono', monospace;
              background: #fff;
              color: #000;
            }
            
            .receipt-container { 
              width: 300px; 
              margin: 0 auto;
              padding: 10px;
              border: 1px dashed #ddd;
            }
            
            .header { 
              text-align: center; 
              margin-bottom: 20px;
              border-bottom: 1px dashed #000;
              padding-bottom: 15px;
            }
            
            .store-name {
              font-family: 'Inter', sans-serif;
              font-weight: 700;
              font-size: 18px;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin: 0;
            }
            
            .store-info {
              font-size: 10px;
              line-height: 1.4;
              margin: 5px 0;
            }
            
            .receipt-info {
              display: flex;
              justify-content: space-between;
              font-size: 10px;
              margin: 10px 0;
            }
            
            .section-title {
              font-size: 12px;
              font-weight: 600;
              margin: 15px 0 8px 0;
              border-bottom: 1px solid #ddd;
              padding-bottom: 3px;
            }
            
            .items-list {
              margin: 10px 0;
            }
            
            .item-row {
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              margin: 4px 0;
            }
            
            .item-name {
              flex: 1;
            }
            
            .item-qty {
              margin: 0 10px;
            }
            
            .item-price {
              text-align: right;
              min-width: 60px;
            }
            
            .totals {
              margin-top: 15px;
              border-top: 1px dashed #000;
              padding-top: 10px;
            }
            
            .total-row {
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              margin: 5px 0;
            }
            
            .total-amount {
              font-weight: 700;
              font-size: 14px;
            }
            
            .footer {
              text-align: center;
              margin-top: 20px;
              padding-top: 10px;
              border-top: 1px dashed #000;
              font-size: 10px;
              color: #666;
            }
            
            @media print {
              @page { 
                margin: 0; 
                size: 80mm auto;
              }
              body { 
                padding: 5px; 
                margin: 0;
              }
              .receipt-container { 
                width: 100%;
                border: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            ${printContent}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                setTimeout(function() {
                  window.close();
                }, 100);
              }, 250);
            };
          </script>
        </body>
      </html>
    `);

    WinPrint.document.close();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white rounded-lg shadow-xl w-full max-w-md"
      >
        {/* Header with success animation */}
        <div className="p-6 pt-8">
          <div className="flex justify-center mb-6">
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1.2, opacity: 1 }}
              transition={{ duration: 0.5, type: "spring", stiffness: 150 }}
              className="w-16 h-16 border-8 border-green-500 rounded-full flex items-center justify-center shadow-lg bg-green-500"
            >
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, duration: 0.3 }}
                className="text-2xl"
              >
                <Check className="text-white h-8 w-8" />
              </motion.span>
            </motion.div>
          </div>

          <h2 className="text-xl font-bold text-center mb-2">Sale Completed</h2>
          <p className="text-gray-600 text-center text-sm mb-6">
            Receipt #{receiptData.receiptNo}
          </p>

          {/* Receipt content */}
          <div ref={invoiceRef} className="bg-gray-50 p-4 rounded-lg border">
            {/* Store Info */}
            <div className="text-center mb-4 pb-3 border-b border-dashed">
              <h3 className="font-bold text-lg uppercase tracking-wide">
                {receiptData.storeName}
              </h3>
              {receiptData.address && (
                <p className="text-xs text-gray-600 mt-1">{receiptData.address}</p>
              )}
              {receiptData.phone && (
                <p className="text-xs text-gray-600">Tel: {receiptData.phone}</p>
              )}
            </div>

            {/* Receipt Info */}
            <div className="flex justify-between text-xs mb-3">
              <div>
                <div className="font-semibold">Receipt #</div>
                <div>{receiptData.receiptNo}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold">Date & Time</div>
                <div>
                  {receiptData.date} {receiptData.time}
                </div>
              </div>
            </div>

            {/* Cashier */}
            <div className="text-xs mb-3">
              <div className="font-semibold">Cashier</div>
              <div>{receiptData.cashier}</div>
            </div>

            {/* Customer */}
            {receiptData.customer && (
              <div className="text-xs mb-4 p-2 bg-blue-50 rounded border border-blue-100">
                <div className="font-semibold text-blue-700">Customer</div>
                <div>{receiptData.customer.name}</div>
                {receiptData.customer.phone && (
                  <div>Phone: {receiptData.customer.phone}</div>
                )}
              </div>
            )}

            {/* Items */}
            <div className="mb-4">
              <div className="font-semibold text-sm border-b pb-1 mb-2">ITEMS</div>
              <div className="space-y-1">
                {receiptData.items.map((item, index) => (
                  <div key={index} className="flex justify-between text-xs">
                    <div className="flex-1 truncate">
                      <span className="font-medium">{item.quantity} x</span> {item.name}
                    </div>
                    <div className="font-mono">
                      {item.price.toFixed(2)} {currency}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="border-t border-dashed pt-3">
              <div className="flex justify-between text-sm mb-1">
                <span>Subtotal:</span>
                <span className="font-mono">
                  {receiptData.subtotal.toFixed(2)} {currency}
                </span>
              </div>
              
              {receiptData.discount > 0 && (
                <div className="flex justify-between text-sm mb-1 text-green-600">
                  <span>Discount:</span>
                  <span className="font-mono">
                    -{receiptData.discount.toFixed(2)} {currency}
                  </span>
                </div>
              )}
              
              <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t">
                <span>TOTAL:</span>
                <span className="font-mono">
                  {receiptData.total.toFixed(2)} {currency}
                </span>
              </div>
              
              <div className="flex justify-between text-sm mt-3">
                <span>Cash:</span>
                <span className="font-mono">
                  {receiptData.cash.toFixed(2)} {currency}
                </span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span>Change:</span>
                <span className="font-mono">
                  {receiptData.change.toFixed(2)} {currency}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-4 pt-3 border-t border-dashed text-center">
              <p className="text-xs text-gray-600">Thank you for your business!</p>
              <p className="text-xs text-gray-500 mt-1">
                {new Date().getFullYear()} {receiptData.storeName}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-gray-300 hover:bg-gray-50"
            >
              <X className="h-4 w-4 mr-2" />
              Close
            </Button>
            <Button
              onClick={handlePrint}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Printer className="h-4 w-4 mr-2" />
              Print Receipt
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}