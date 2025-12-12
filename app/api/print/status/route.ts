import { NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export async function GET() {
  try {
    // Check printer using PowerShell command
    const { stdout } = await execAsync('powershell -Command "Get-Printer -Name \'TP805L\' | Select-Object -ExpandProperty PrinterStatus"')
    const printerStatus = stdout.trim().toLowerCase()
    
    console.log('Raw printer status:', printerStatus)
    
    const status = printerStatus.includes('normal') ? 'ready' :
                  printerStatus.includes('error') ? 'error' :
                  printerStatus.includes('offline') ? 'offline' : 'unknown'

    // Get additional printer info
    const { stdout: printerInfo } = await execAsync('powershell -Command "Get-Printer -Name \'TP805L\' | Format-List PortName,Shared,ShareName"')
    console.log('Printer info:', printerInfo)

    return NextResponse.json({
      isConnected: status === 'ready',
      status,
      printerName: 'TP805L',
      portName: 'USB001', // This is the port we found from the previous command
      details: printerInfo
    })
  } catch (error) {
    console.error('Error checking printer status:', error)
    return NextResponse.json({
      isConnected: false,
      status: 'error',
      error: error instanceof Error ? error.message : 'Failed to check printer status',
      printerName: 'TP805L'
    })
  }
} 