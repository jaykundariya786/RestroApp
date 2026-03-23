export const CURRENCY_CONFIG = {
  symbol: "₹",
  code: "INR",
  name: "Indian Rupee",
  locale: "en-IN",
};

export const formatCurrency = (amount) => {
  return `${CURRENCY_CONFIG.symbol}${amount.toFixed(2)}`;
};

export const formatCurrencyWithCommas = (amount) => {
  return `${CURRENCY_CONFIG.symbol}${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const parseCurrency = (currencyString) => {
  return parseFloat(
    currencyString.replace(CURRENCY_CONFIG.symbol, "").replace(/,/g, "")
  );
};
