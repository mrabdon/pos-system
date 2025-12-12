import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET() {
  try {
    // For Windows
    if (process.platform === 'win32') {
      const { stdout } = await execAsync('powershell -Command "Get-Printer | Select-Object Name, Type, DeviceType, PortName, DriverName, Shared, Published, ComputerName, Default | ConvertTo-Json"');
      const printers = JSON.parse(stdout || '[]');
      
      return NextResponse.json(printers.map((printer: any) => ({
        name: printer.Name,
        isDefault: printer.Default || false,
        type: 'receipt', // Default type
        connection: printer.PortName || 'local',
      })));
    }
    // For macOS
    else if (process.platform === 'darwin') {
      const { stdout } = await execAsync('lpstat -p -d');
      const lines = stdout.split('\n').filter(line => line.trim() !== '');
      const defaultPrinter = lines.find(line => line.includes('system default')) || '';
      const defaultPrinterName = defaultPrinter.split(' ')[1] || '';
      
      const printers = lines
        .filter(line => line.startsWith('printer') && !line.includes('disabled'))
        .map(line => {
          const name = line.split(' ')[1];
          return {
            name,
            isDefault: name === defaultPrinterName,
            type: 'receipt',
            connection: 'local',
          };
        });
      
      return NextResponse.json(printers);
    }
    // For Linux
    else {
      const { stdout } = await execAsync('lpstat -p -d');
      const lines = stdout.split('\n').filter(line => line.trim() !== '');
      const defaultPrinter = lines.find(line => line.includes('system default')) || '';
      const defaultPrinterName = defaultPrinter.split(' ')[1] || '';
      
      const printers = lines
        .filter(line => line.startsWith('printer') && !line.includes('disabled'))
        .map(line => {
          const name = line.split(' ')[1];
          return {
            name,
            isDefault: name === defaultPrinterName,
            type: 'receipt',
            connection: 'local',
          };
        });
      
      return NextResponse.json(printers);
    }
  } catch (error) {
    console.error('Error fetching printers:', error);
    
    // Fallback to browser's print dialog if available
    if (typeof window !== 'undefined' && 'print' in window) {
      return NextResponse.json([{
        name: 'Browser Print Dialog',
        isDefault: true,
        type: 'receipt',
        connection: 'browser',
      }]);
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch printers' },
      { status: 500 }
    );
  }
}
