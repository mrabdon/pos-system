export const formatCurrency = (amount: number, currency: string = 'PHP'): string => {
  const currencySymbols: { [key: string]: string } = {
    LKR: 'Php. ',
    INR: 'Php. ',
    USD: 'Php. ',
    EUR: 'Php. ',
    GBP: 'Php. ',
    CAD: 'Php. '
  }

  const symbol = currencySymbols[currency] || currencySymbols['LKR']
  return `${symbol}${amount.toFixed(2)}`
} 