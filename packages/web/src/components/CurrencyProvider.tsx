'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';

type Currency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'local';

interface CurrencyContextType {
  displayCurrency: Currency;
  setDisplayCurrency: (currency: Currency) => void;
  rates: Record<string, number>;
  isLoading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(
  undefined
);

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}

interface CurrencyProviderProps {
  children: ReactNode;
}

export default function CurrencyProvider({ children }: CurrencyProviderProps) {
  const [displayCurrency, setDisplayCurrency] = useState<Currency>('USD');
  const [rates, setRates] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(false);

  // Load saved preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('preferredCurrency');
    if (saved && ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'local'].includes(saved)) {
      setDisplayCurrency(saved as Currency);
    }
  }, []);

  // Save preference to localStorage
  useEffect(() => {
    localStorage.setItem('preferredCurrency', displayCurrency);
  }, [displayCurrency]);

  // Fetch exchange rates when component mounts or currency changes
  useEffect(() => {
    const fetchRates = async () => {
      if (displayCurrency === 'local') return;

      setIsLoading(true);
      try {
        const response = await fetch('/api/currency/rates');
        if (response.ok) {
          const data = await response.json();
          setRates(data.rates || {});
        }
      } catch (error) {
        console.error('Failed to fetch currency rates:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRates();
  }, [displayCurrency]);

  return (
    <CurrencyContext.Provider
      value={{
        displayCurrency,
        setDisplayCurrency,
        rates,
        isLoading,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}
