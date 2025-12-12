import { NextResponse } from 'next/server'
import { ThermalPrinter, PrinterTypes, CharacterSet } from 'node-thermal-printer'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'
import { generateReceiptPDF } from '@/lib/utils/pdf-generator'
import { existsSync } from 'fs'

const execAsync = promisify(exec)

// 80mm thermal printer settings - adjusted for actual printable area
const PRINTER_WIDTH = 48 // Increased width to prevent cutoff
const LEFT_MARGIN = 1 // Reduced left margin for more space
const LINE_SEPARATOR = '='.repeat(PRINTER_WIDTH - (LEFT_MARGIN * 2))

async function checkPrinterStatus(): Promise<boolean> {
  try {
    const { stdout } = await execAsync('powershell -Command "Get-Printer -Name \'TP805L\' | Select-Object -ExpandProperty PrinterStatus"')
    const status = stdout.trim().toLowerCase()
    return status.includes('normal')
  } catch (error) {
    console.error('Error checking printer status:', error)
    return false
  }
}

// Helper function to add safe left padding with margin
function safePrint(printer: any, text: string): void {
  // Add consistent left margin
  printer.println(' '.repeat(LEFT_MARGIN) + text)
}

// Helper function to format line with left and right alignment
function formatLine(left: string, right: string, width: number = PRINTER_WIDTH): string {
  const maxLeftLength = width - right.length - (LEFT_MARGIN * 2) - 2 // Account for margins and spacing
  const truncatedLeft = left.length > maxLeftLength ? left.substring(0, maxLeftLength) : left
  const spaces = width - truncatedLeft.length - right.length - (LEFT_MARGIN * 2)
  return truncatedLeft + ' '.repeat(Math.max(1, spaces)) + right
}

// Helper function to create centered text with proper padding
function centerText(text: string, width: number = PRINTER_WIDTH): string {
  const effectiveWidth = width - (LEFT_MARGIN * 2)
  if (text.length >= effectiveWidth) {
    return text.substring(0, effectiveWidth)
  }
  const totalPadding = effectiveWidth - text.length
  const leftPad = Math.floor(totalPadding / 2)
  const rightPad = totalPadding - leftPad
  return ' '.repeat(leftPad) + text + ' '.repeat(rightPad)
}

// Helper function to truncate text to fit width
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength - 3) + '...'
}

export async function POST(req: Request) {
  try {
    const data = await req.json()
    
    // Check printer status first
    const isPrinterConnected = await checkPrinterStatus()
    
    if (!isPrinterConnected) {
      // Ensure receipts directory exists before generating PDF
      const receiptsDir = join(process.cwd(), 'public', 'receipts')
      if (!existsSync(receiptsDir)) {
        await mkdir(receiptsDir, { recursive: true })
      }
      
      // If printer is not connected, generate PDF instead
      const pdfUrl = await generateReceiptPDF(data)
      return NextResponse.json({
        success: true,
        type: 'pdf',
        message: 'Printer not connected. Receipt saved as PDF.',
        pdfUrl
      })
    }

    // Configure thermal printer for 80mm paper
    const printer = new ThermalPrinter({
      type: PrinterTypes.EPSON,
      interface: `//./USB001`,
      characterSet: CharacterSet.PC437_USA,
      removeSpecialCharacters: false, // Changed to false to support extended characters
      lineCharacter: "-",
      width: PRINTER_WIDTH,
      options: {
        timeout: 30000
      }
    })

    // Set font and print density
    printer.raw(Buffer.from([0x1B, 0x37, 0x07, 0x64, 0x64])) // Max density
    printer.raw(Buffer.from([0x1B, 0x74, 0x02])) // Select Codepage PC858 for extended characters
    
    // Initialize printer and ensure left alignment with proper spacing
    printer.alignLeft()
    printer.newLine()

    // Store Header - with proper spacing and alignment
    printer.alignCenter()
    printer.setTextSize(1, 1)
    printer.bold(true)
    printer.println(data.storeName.toUpperCase())
    printer.setTextSize(0, 0)
    printer.bold(false)
    printer.println(data.address)
    printer.println(`Tel: ${data.phone}`)
    printer.newLine()
    
    // Decorative separator
    safePrint(printer, LINE_SEPARATOR)
    printer.alignCenter()
    printer.bold(true)
    printer.println('SALES RECEIPT')
    printer.bold(false)
    safePrint(printer, LINE_SEPARATOR)

    // Receipt Info
    safePrint(printer, formatLine('Receipt No:', data.receiptNo))
    safePrint(printer, formatLine('Date:', data.date))
    safePrint(printer, formatLine('Time:', data.time))
    safePrint(printer, formatLine('Cashier:', data.cashier))
    safePrint(printer, LINE_SEPARATOR)

    // Items Header with proper column alignment
    printer.bold(true)
    safePrint(printer, 'ITEM'.padEnd(22) + 'QTY'.padStart(11) + 'PRICE'.padStart(14))
    printer.bold(false)
    safePrint(printer, LINE_SEPARATOR)

    // Items with proper column alignment
    data.items.forEach((item: any) => {
      const itemName = truncateText(item.name, 30)
      const qty = item.quantity.toString().padStart(2)
      const price = `${item.price.toFixed(2)}`.padStart(12)
      
      const line = `${' '.repeat(LEFT_MARGIN)}${itemName.padEnd(28)}${qty.padEnd(2)}  ${price}`
      safePrint(printer, line)
    })

    safePrint(printer, LINE_SEPARATOR)

    // Totals section
    safePrint(printer, formatLine('Subtotal:', `Php ${data.subtotal.toFixed(2)}`))
    
    if (data.discount > 0) {
      safePrint(printer, formatLine('Discount:', `Php ${data.discount.toFixed(2)}`))
    }
    
    safePrint(printer, '----------------------------------------')
    printer.bold(true)
    safePrint(printer, formatLine('TOTAL:', `Php ${data.total.toFixed(2)}`))
    printer.bold(false)
    printer.newLine()

    // Payment Details
    safePrint(printer, LINE_SEPARATOR)
    printer.alignCenter()
    printer.bold(true)
    printer.println('PAYMENT DETAILS')
    printer.bold(false)
    safePrint(printer, '----------------------------------------')
    safePrint(printer, formatLine('Cash :', `Php ${data.cash.toFixed(2)}`))
    safePrint(printer, formatLine('Change:', `Php ${data.change.toFixed(2)}`))
    safePrint(printer, LINE_SEPARATOR)

    // Footer
    printer.alignCenter()
    printer.newLine()
    printer.setTextSize(0, 1) // Double height
    printer.bold(true)
    printer.println('THANK YOU!')
    printer.setTextSize(0, 0)
    printer.bold(false)
    printer.println('We value your choice!')
    printer.println('Thanks for shopping with us.')
    printer.bold(true)
    printer.println('Have a fresh and happy day!')
    printer.bold(false)
    printer.newLine()
    
    // Company info
    safePrint(printer, '----------------------------------------')
    printer.alignCenter()
    printer.println('Software by SoftForge')
    printer.println('Tel: 0781316093')
    safePrint(printer, '----------------------------------------')

  
    printer.partialCut()

    try {
      // For USB thermal printers, use the execute method directly
      // This sends the print job directly to the USB port
      await printer.execute()
      
      return NextResponse.json({
        success: true,
        type: 'thermal',
        message: 'Receipt printed successfully'
      })
      
    } catch (printError) {
      console.error('Direct USB printing failed, trying file method:', printError)
      
      try {
        // Fallback: Get buffer and save to temp file for alternative printing
        const buffer = await printer.getBuffer()
        const tempFile = join(process.cwd(), 'temp-receipt.prn')
        await writeFile(tempFile, buffer)

        // Try file-based printing methods
        try {
          // Method 1: Copy to printer share
          await execAsync(`copy /b "${tempFile}" "\\\\localhost\\TP805L"`)
        } catch (copyError) {
          // Method 2: PowerShell Out-Printer
          await execAsync(`powershell -Command "Get-Content -Path '${tempFile}' -Raw | Out-Printer -Name 'TP805L'"`)
        }

        // Clean up temp file
        try {
          await execAsync(`del "${tempFile}"`)
        } catch (cleanupError) {
          console.log('Cleanup warning:', cleanupError)
        }
        
        return NextResponse.json({
          success: true,
          type: 'thermal',
          message: 'Receipt printed successfully (fallback method)'
        })
        
      } catch (fallbackError) {
        console.error('All print methods failed:', fallbackError)
        
        // Final fallback to PDF generation
        const receiptsDir = join(process.cwd(), 'public', 'receipts')
        if (!existsSync(receiptsDir)) {
          await mkdir(receiptsDir, { recursive: true })
        }
        
        const pdfUrl = await generateReceiptPDF(data)
        return NextResponse.json({
          success: true,
          type: 'pdf',
          message: 'Thermal printing failed. Receipt saved as PDF.',
          pdfUrl
        })
      }
    }
    
  } catch (error: any) {
    console.error('Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to process print request' },
      { status: 500 }
    )
  }
}
 