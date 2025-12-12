export const formatCurrency = (value: number): string => {
  return `Rs. ${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export const formatCurrencyForPdf = (value: number): string => {
  return `Rs. ${value.toFixed(2)}`
}
