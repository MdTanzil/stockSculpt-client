// Shop currency symbol, set from shop settings (default $).
export const currencySymbol = () =>
  localStorage.getItem("stocksculpt-currency") || "$";
export const setCurrencySymbol = (symbol) => {
  if (symbol) localStorage.setItem("stocksculpt-currency", symbol);
};
export const formatPrice = (value) =>
  `${currencySymbol()}${(Number(value) || 0).toFixed(2)}`;
