import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { accountAPI, transactionAPI } from '../api';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [balances, setBalances] = useState({});
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);

  // Ledger state
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [ledgers, setLedgers] = useState([]);
  const [isLoadingLedgers, setIsLoadingLedgers] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [systemDeposits, setSystemDeposits] = useState([]);
  const [isLoadingSystemDeposits, setIsLoadingSystemDeposits] = useState(false);

  // App state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  // Transfer state
  const [transferFrom, setTransferFrom] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferError, setTransferError] = useState('');
  const [transferSuccess, setTransferSuccess] = useState('');

  // Deposit state
  const [depositToAccount, setDepositToAccount] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositReference, setDepositReference] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositError, setDepositError] = useState('');
  const [depositSuccess, setDepositSuccess] = useState('');

  // PDF Download state
  const [pdfFromDate, setPdfFromDate] = useState('');
  const [pdfToDate, setPdfToDate] = useState('');
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      fetchLedger(selectedAccount);
      fetchTransactions(selectedAccount);
      fetchSystemDeposits(selectedAccount);
    }
  }, [selectedAccount]);

  async function fetchAccounts() {
    setIsLoadingAccounts(true);
    try {
      const data = await accountAPI.getAll();
      const accountList = data.accounts || data || [];
      setAccounts(accountList);

      // Auto-select first account if none is selected
      if (accountList.length > 0 && !selectedAccount) {
        setSelectedAccount(accountList[0]._id);
      }

      // Fetch balance for each account
      const balanceMap = {};
      await Promise.all(
        accountList.map(async (acc) => {
          try {
            const balData = await accountAPI.getBalance(acc._id);
            balanceMap[acc._id] = balData.balance ?? balData ?? 0;
          } catch {
            balanceMap[acc._id] = 0;
          }
        })
      );
      setBalances(balanceMap);
    } catch (err) {
      console.error('Failed to fetch accounts:', err);
    } finally {
      setIsLoadingAccounts(false);
    }
  }

  async function fetchLedger(accountId) {
    setIsLoadingLedgers(true);
    try {
      const data = await accountAPI.getLedger(accountId);
      setLedgers(data.ledgers || []);
    } catch (err) {
      console.error('Failed to fetch ledger:', err);
    } finally {
      setIsLoadingLedgers(false);
    }
  }

  async function fetchTransactions(accountId) {
    setIsLoadingTransactions(true);
    try {
      const data = await transactionAPI.getHistory(accountId);
      // Assuming response contains a transactions array or is the array itself
      setTransactions(data.transactions || data || []);
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setIsLoadingTransactions(false);
    }
  }

  async function fetchSystemDeposits(accountId) {
    setIsLoadingSystemDeposits(true);
    try {
      const data = await transactionAPI.getSystemDepositHistory(accountId);
      setSystemDeposits(data.transactions || data || []);
    } catch (err) {
      console.error('Failed to fetch system deposits:', err);
    } finally {
      setIsLoadingSystemDeposits(false);
    }
  }

  async function handleCreateAccount() {
    setIsCreatingAccount(true);
    try {
      const data = await accountAPI.create();
      await fetchAccounts();
      if (data?.account?._id) {
        setSelectedAccount(data.account._id);
      }
    } catch (err) {
      console.error('Failed to create account:', err);
      alert('Failed to create account');
    } finally {
      setIsCreatingAccount(false);
    }
  }

  async function handleTransfer(e) {
    e.preventDefault();
    setTransferError('');
    setTransferSuccess('');

    if (!transferFrom || !transferTo || !transferAmount) {
      setTransferError('All fields are required');
      return;
    }

    if (Number(transferAmount) <= 0) {
      setTransferError('Amount must be greater than zero');
      return;
    }

    setIsTransferring(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      await transactionAPI.transfer(transferFrom, transferTo, Number(transferAmount), idempotencyKey);
      
      setTransferSuccess('Transfer completed successfully!');
      
      // Clear form except 'from' account if desired, but let's clear all for clean state
      setTransferTo('');
      setTransferAmount('');
      
      // Fetch latest balances
      await fetchAccounts();
    } catch (err) {
      setTransferError(err.response?.data?.message || err.message || 'Transfer failed');
    } finally {
      setIsTransferring(false);
    }
  }

  async function handleDeposit(e) {
    e.preventDefault();
    setDepositError('');
    setDepositSuccess('');

    if (!depositToAccount || !depositAmount) {
      setDepositError('Target account and amount are required');
      return;
    }

    if (Number(depositAmount) <= 0) {
      setDepositError('Amount must be greater than zero');
      return;
    }

    setIsDepositing(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      await transactionAPI.cashDeposit(depositToAccount, Number(depositAmount), idempotencyKey);
      
      setDepositSuccess('Deposit completed successfully!');
      
      setDepositToAccount('');
      setDepositAmount('');
      setDepositReference('');
      
      if (selectedAccount) {
         fetchTransactions(selectedAccount);
         fetchLedger(selectedAccount);
         fetchSystemDeposits(selectedAccount);
      }
      await fetchAccounts();
    } catch (err) {
      console.error('Failed to execute deposit:', err);
      setDepositError(err.response?.data?.message || 'Failed to execute deposit. Check account IDs.');
    } finally {
      setIsDepositing(false);
    }
  }

  async function handleDownloadPDF() {
    if (!pdfFromDate || !pdfToDate) {
      setPdfError('Please select both From and To dates.');
      return;
    }
    setPdfError('');
    setIsDownloadingPDF(true);
    try {
      const blob = await transactionAPI.downloadHistoryPDF(selectedAccount, pdfFromDate, pdfToDate);
      
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transactions-${selectedAccount}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      setPdfError('Failed to generate PDF. Please try again.');
    } finally {
      setIsDownloadingPDF(false);
    }
  }

  // Calculate total balance
  const totalBalance = Object.values(balances).reduce((sum, b) => sum + (Number(b) || 0), 0);

  // Calculate history metrics for selected account
  const totalCredit = ledgers.filter(l => l.type === 'CREDIT').reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const totalDebit = ledgers.filter(l => l.type === 'DEBIT').reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const selectedAccountDetails = accounts.find(a => a._id === selectedAccount);

  // Format currency
  function formatCurrency(amount, currency = 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  }

  // Get user initials
  function getInitials(name) {
    if (!name) return '??';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  // Status badge helper
  function getStatusBadge(status) {
    const s = (status || '').toUpperCase();
    if (s === 'ACTIVE')
      return (
        <span className="px-2 py-1 rounded bg-success-green/10 text-success-green text-label-sm text-[10px] uppercase tracking-wider font-bold">
          Active
        </span>
      );
    if (s === 'FROZEN')
      return (
        <span className="px-2 py-1 rounded bg-warning-amber/10 text-warning-amber text-label-sm text-[10px] uppercase tracking-wider font-bold">
          Frozen
        </span>
      );
    if (s === 'CLOSED')
      return (
        <span className="px-2 py-1 rounded bg-danger-red/10 text-danger-red text-label-sm text-[10px] uppercase tracking-wider font-bold">
          Closed
        </span>
      );
    return (
      <span className="px-2 py-1 rounded bg-outline-variant/20 text-outline text-label-sm text-[10px] uppercase tracking-wider font-bold">
        {status || 'Unknown'}
      </span>
    );
  }

  // Account icon helper
  const accountIcons = ['account_balance_wallet', 'savings', 'credit_card', 'wallet', 'payments'];

  return (
    <div className="bg-background text-on-surface h-screen flex overflow-hidden">
      {/* Side Nav */}
      <aside className="h-screen w-64 fixed left-0 top-0 bg-surface-container-lowest border-r border-border-slate flex flex-col shadow-sm z-20">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-sm fill">account_balance</span>
            </div>
            <h1 className="text-headline-lg font-bold text-primary">Tranzact</h1>
          </div>
          <p className="text-label-sm text-on-surface-variant uppercase tracking-wider pl-11">
            Ledger System
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-secondary-container text-on-secondary-container font-bold scale-[0.98]'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className={`material-symbols-outlined ${activeTab === 'dashboard' ? 'fill' : ''}`}>dashboard</span>
            <span className="text-label-md">Dashboard</span>
          </button>
          <button
            onClick={() => setActiveTab('transfer')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all cursor-pointer ${
              activeTab === 'transfer'
                ? 'bg-secondary-container text-on-secondary-container font-bold scale-[0.98]'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className={`material-symbols-outlined ${activeTab === 'transfer' ? 'fill' : ''}`}>swap_horiz</span>
            <span className="text-label-md">Transfers</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-secondary-container text-on-secondary-container font-bold scale-[0.98]'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className={`material-symbols-outlined ${activeTab === 'history' ? 'fill' : ''}`}>history</span>
            <span className="text-label-md">History</span>
          </button>
          <button
            onClick={() => setActiveTab('staff')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all cursor-pointer ${
              activeTab === 'staff'
                ? 'bg-secondary-container text-on-secondary-container font-bold scale-[0.98]'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className={`material-symbols-outlined ${activeTab === 'staff' ? 'fill' : ''}`}>payments</span>
            <span className="text-label-md">Staff Tools</span>
          </button>
        </nav>

        <div className="p-4 border-t border-border-slate">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-lg cursor-pointer"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="text-label-md">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 ml-64 flex flex-col h-screen">
        {/* Top Nav */}
        <header className="sticky top-0 bg-surface border-b border-border-slate h-16 px-10 w-full flex justify-between items-center z-10">
          <div className="flex items-center" />
          <div className="flex items-center gap-4">
            <button className="p-2 text-on-surface-variant hover:text-secondary transition-colors rounded-full hover:bg-surface-container cursor-pointer">
              <span className="material-symbols-outlined">notifications</span>
            </button>
            <div className="h-8 w-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-bold text-sm">
              {getInitials(user?.name)}
            </div>
          </div>
        </header>

        {/* Main Scrollable Canvas */}
        <main className="flex-1 overflow-y-auto p-6 pb-24">
          {activeTab === 'dashboard' ? (
            <div className="max-w-[1280px] mx-auto space-y-6 animate-fade-in">
              {/* Welcome Hero & Balance */}
            <section className="bg-primary-container text-on-primary p-8 rounded-xl shadow-card relative overflow-hidden">
              <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div>
                  <h2 className="text-body-lg text-inverse-primary mb-2">
                    Total Consolidated Balance
                  </h2>
                  <div className="text-currency-display tracking-tight">
                    {isLoadingAccounts ? (
                      <span className="animate-pulse-glow">Loading...</span>
                    ) : (
                      formatCurrency(totalBalance)
                    )}
                  </div>
                  <p className="text-body-sm text-inverse-primary mt-2">
                    Across {accounts.length} active ledger account{accounts.length !== 1 ? 's' : ''}.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 md:justify-end">
                  <button
                    onClick={() => setActiveTab('transfer')}
                    className="bg-secondary text-white px-6 py-3 rounded-lg text-label-md flex items-center justify-center gap-2 hover:bg-secondary/90 transition-colors shadow-sm cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">swap_horiz</span>
                    Initiate Transfer
                  </button>
                  <button
                    onClick={handleCreateAccount}
                    disabled={isCreatingAccount}
                    className="bg-transparent border border-secondary text-secondary px-6 py-3 rounded-lg text-label-md flex items-center justify-center gap-2 hover:bg-secondary/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCreatingAccount ? (
                      <span className="material-symbols-outlined text-[20px] animate-spin">refresh</span>
                    ) : (
                      <span className="material-symbols-outlined text-[20px]">add</span>
                    )}
                    Create New Account
                  </button>
                </div>
              </div>
              {/* Decorative Background element */}
              <div className="absolute -right-20 -top-20 w-64 h-64 bg-secondary-container/10 rounded-full blur-3xl" />
            </section>

            {/* Accounts Grid */}
            <section>
              <div className="flex justify-between items-end mb-4">
                <h3 className="text-headline-md text-on-surface">Active Accounts</h3>
              </div>

              {isLoadingAccounts ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="bg-surface-container-lowest rounded-xl p-6 shadow-card border border-transparent animate-pulse"
                    >
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-surface-container-high" />
                          <div>
                            <div className="h-3 w-20 bg-surface-container-high rounded mb-2" />
                            <div className="h-4 w-24 bg-surface-container-high rounded" />
                          </div>
                        </div>
                        <div className="h-5 w-14 bg-surface-container-high rounded" />
                      </div>
                      <div>
                        <div className="h-3 w-24 bg-surface-container-high rounded mb-2" />
                        <div className="h-7 w-36 bg-surface-container-high rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : accounts.length === 0 ? (
                <div className="bg-surface-container-lowest rounded-xl p-12 shadow-card border border-surface-variant text-center">
                  <span className="material-symbols-outlined text-[48px] text-outline-variant mb-4 block">
                    account_balance_wallet
                  </span>
                  <p className="text-headline-md text-on-surface mb-2">No accounts yet</p>
                  <p className="text-body-sm text-text-muted">
                    Create your first ledger account to get started.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {accounts.map((acc, idx) => (
                    <div
                      key={acc._id}
                      onClick={() => setSelectedAccount(acc._id)}
                      className={`bg-surface-container-lowest rounded-xl p-6 shadow-card border card-hover transition-all cursor-pointer ${
                        selectedAccount === acc._id ? 'border-secondary ring-1 ring-secondary/50' : 'border-transparent'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center">
                            <span className="material-symbols-outlined text-primary">
                              {accountIcons[idx % accountIcons.length]}
                            </span>
                          </div>
                          <div>
                            <p className="text-label-sm text-on-surface-variant">
                              {acc.currency || 'INR'} Account
                            </p>
                            <p className="text-body-md font-medium">
                              {acc._id || 'N/A'}
                            </p>
                          </div>
                        </div>
                        {getStatusBadge(acc.status)}
                      </div>
                      <div>
                        <p className="text-label-sm text-on-surface-variant mb-1">
                          Available Balance
                        </p>
                        <p className="text-headline-lg text-on-surface">
                          {balances[acc._id] !== undefined
                            ? formatCurrency(balances[acc._id], acc.currency)
                            : '—'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Ledger Entries Section */}
            {selectedAccount && (
              <section className="mt-8">
                <div className="flex justify-between items-end mb-4">
                  <h3 className="text-headline-md text-on-surface">Ledger Entries</h3>
                </div>
                
                <div className="bg-surface-container-lowest rounded-xl shadow-card overflow-hidden border border-border-slate">
                  {isLoadingLedgers ? (
                    <div className="p-12 text-center text-on-surface-variant">
                      <span className="animate-pulse-glow">Loading ledger...</span>
                    </div>
                  ) : ledgers.length === 0 ? (
                    <div className="p-12 text-center text-on-surface-variant flex flex-col items-center justify-center">
                       <span className="material-symbols-outlined text-[48px] text-outline-variant mb-4 block">
                        receipt_long
                      </span>
                      <p className="text-headline-md text-on-surface mb-2">No ledger entries</p>
                      <p className="text-body-sm text-text-muted">
                        This account doesn't have any ledger entries yet.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-surface-container-low border-b border-border-slate">
                          <tr>
                            <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant">Date</th>
                            <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant">Type</th>
                            <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant">Transaction ID</th>
                            <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-slate">
                          {ledgers.map(entry => {
                            const accCurrency = accounts.find(a => a._id === selectedAccount)?.currency || 'INR';
                            return (
                            <tr key={entry._id} className="hover:bg-surface/50 transition-colors">
                              <td className="px-6 py-4 text-body-sm whitespace-nowrap text-on-surface">
                                {new Date(entry.transaction?.createdAt || entry._id ? parseInt(entry._id.substring(0,8), 16)*1000 : Date.now()).toLocaleDateString('en-IN', {
                                  year: 'numeric', month: 'short', day: 'numeric',
                                  hour: '2-digit', minute: '2-digit'
                                })}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider font-bold ${
                                  entry.type === 'CREDIT' 
                                    ? 'bg-success-green/10 text-success-green' 
                                    : 'bg-danger-red/10 text-danger-red'
                                }`}>
                                  {entry.type}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-body-sm font-mono text-on-surface-variant">
                                {entry.transaction?._id || 'Initial Deposit'}
                              </td>
                              <td className={`px-6 py-4 text-body-md font-medium text-right whitespace-nowrap ${
                                  entry.type === 'CREDIT' ? 'text-success-green' : 'text-on-surface'
                                }`}>
                                {entry.type === 'CREDIT' ? '+' : '-'}{formatCurrency(entry.amount, accCurrency)}
                              </td>
                            </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
          ) : activeTab === 'transfer' ? (
            <div className="max-w-[1280px] mx-auto animate-fade-in grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="col-span-12 lg:col-span-7 space-y-6">
                <h2 className="text-headline-lg font-bold text-on-surface">Initiate Transfer</h2>
                <div className="bg-surface-container-lowest p-8 rounded-xl shadow-card border border-border-slate">
                {transferSuccess && (
                  <div className="mb-6 p-4 bg-success-green/10 border border-success-green/20 rounded-lg flex items-start gap-3">
                    <span className="material-symbols-outlined text-success-green">check_circle</span>
                    <div>
                      <p className="text-body-md font-bold text-success-green">Success</p>
                      <p className="text-body-sm text-success-green/80">{transferSuccess}</p>
                    </div>
                  </div>
                )}
                
                {transferError && (
                  <div className="mb-6 p-4 bg-danger-red/10 border border-danger-red/20 rounded-lg flex items-start gap-3">
                    <span className="material-symbols-outlined text-danger-red">error</span>
                    <div>
                      <p className="text-body-md font-bold text-danger-red">Error</p>
                      <p className="text-body-sm text-danger-red/80">{transferError}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleTransfer} className="space-y-6">
                  <div>
                    <label className="block text-label-md text-on-surface-variant mb-2">
                      Source Account
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant">account_balance_wallet</span>
                      <select
                        value={transferFrom}
                        onChange={(e) => setTransferFrom(e.target.value)}
                        className="w-full bg-surface-container-low border border-border-slate rounded-lg pl-12 pr-4 py-3 text-body-md focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all appearance-none"
                        required
                      >
                        <option value="" disabled>Select an account</option>
                        {accounts.map(acc => (
                          <option key={acc._id} value={acc._id}>
                            {acc.currency} Account ending in {acc._id.slice(-4)} - Available: {balances[acc._id] !== undefined ? formatCurrency(balances[acc._id], acc.currency) : '...'}
                          </option>
                        ))}
                      </select>
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant pointer-events-none">expand_more</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-label-md text-on-surface-variant mb-2">
                      Destination Account ID
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant">badge</span>
                      <input
                        type="text"
                        placeholder="Paste recipient's exact 24-character ID"
                        value={transferTo}
                        onChange={(e) => setTransferTo(e.target.value)}
                        className="w-full bg-surface-container-low border border-border-slate rounded-lg pl-12 pr-4 py-3 text-body-md focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-label-md text-on-surface-variant mb-2">
                      Transfer Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant">payments</span>
                      <input
                        type="number"
                        placeholder="0.00"
                        min="0.01"
                        step="0.01"
                        value={transferAmount}
                        onChange={(e) => setTransferAmount(e.target.value)}
                        className="w-full bg-surface-container-low border border-border-slate rounded-lg pl-12 pr-4 py-3 text-body-md focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isTransferring}
                    className="w-full bg-secondary text-white py-3 rounded-lg text-label-md font-bold flex items-center justify-center gap-2 hover:bg-secondary/90 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                  >
                    {isTransferring ? (
                      <>
                        <span className="material-symbols-outlined animate-spin text-[20px]">refresh</span>
                        Processing...
                      </>
                    ) : (
                      <>
                        Transfer Funds
                        <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Security & Info Cards (Right Column) */}
            <div className="col-span-12 lg:col-span-5 space-y-6">
              {/* Security Card */}
              <div className="bg-surface-container-lowest rounded-xl border border-border-slate p-6 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-success-green/5 rounded-bl-[100px] -z-0"></div>
                
                <div className="flex items-center gap-4 mb-4 relative z-10">
                  <div className="w-12 h-12 rounded-full bg-success-green/10 text-success-green flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]">gpp_good</span>
                  </div>
                  <div>
                    <h3 className="text-headline-md font-bold text-on-surface">Bank-Grade Security</h3>
                    <p className="text-body-sm text-text-muted">Protected by 256-bit encryption</p>
                  </div>
                </div>
                
                <div className="space-y-4 relative z-10">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-outline-variant text-[20px] mt-0.5">verified_user</span>
                    <p className="text-body-sm text-on-surface-variant">Your transaction data is encrypted end-to-end and never shared with third parties.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-outline-variant text-[20px] mt-0.5">account_balance</span>
                    <p className="text-body-sm text-on-surface-variant">Transfers are settled immediately on the immutable ledger.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-outline-variant text-[20px] mt-0.5">policy</span>
                    <p className="text-body-sm text-on-surface-variant">Protected by the Tranzact Zero Liability Policy against unauthorized transactions.</p>
                  </div>
                </div>
              </div>

              {/* Transfer Limits Card */}
              <div className="bg-surface-container-lowest rounded-xl border border-border-slate p-6 shadow-sm">
                <h3 className="text-headline-md font-bold text-on-surface mb-4">Transfer Limits</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-border-slate">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px]">today</span>
                      <span className="text-label-md">Daily Limit</span>
                    </div>
                    <span className="font-mono font-bold text-on-surface">₹1,00,000</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-border-slate">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px]">calendar_month</span>
                      <span className="text-label-md">Monthly Limit</span>
                    </div>
                    <span className="font-mono font-bold text-on-surface">₹5,00,000</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[20px]">schedule</span>
                      <span className="text-label-md">Processing Time</span>
                    </div>
                    <span className="font-bold text-success-green bg-success-green/10 px-2 py-0.5 rounded text-[12px]">INSTANT</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          ) : activeTab === 'history' ? (
            <div className="max-w-[1280px] mx-auto animate-fade-in space-y-6">
              {/* Page Header */}
              <div className="mb-8">
                <h1 className="text-headline-xl font-bold text-primary">Transaction History</h1>
                <p className="text-body-lg text-text-muted mt-2">View and filter immutable ledger records.</p>
              </div>

              {!selectedAccount ? (
                <div className="bg-surface-container-lowest p-8 rounded-xl shadow-card border border-border-slate text-center">
                  <p className="text-headline-md text-on-surface mb-2">No Account Selected</p>
                  <p className="text-body-sm text-text-muted">
                    Please select an account from the Dashboard tab first.
                  </p>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className="mt-6 bg-secondary text-white px-6 py-2 rounded-lg text-label-md hover:bg-secondary/90 transition-colors cursor-pointer"
                  >
                    Go to Dashboard
                  </button>
                </div>
              ) : (
                <>
                  {/* Top Row: Account Details & Summary Metrics */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Account Details */}
                    <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-border-slate hover:shadow-md hover:border-outline-variant transition-all overflow-hidden flex flex-col p-6 lg:col-span-6 h-full">
                      <h3 className="font-headline-md text-headline-md text-primary mb-6">Account Details</h3>
                      <div className="flex-1 flex flex-col justify-center gap-4">
                        <div className="flex items-center justify-between border-b border-border-slate pb-4">
                          <span className="text-label-md text-text-muted">Account ID</span>
                          <span className="text-body-md font-mono">{selectedAccountDetails?._id}</span>
                        </div>
                        <div className="flex items-center justify-between border-b border-border-slate pb-4">
                          <span className="text-label-md text-text-muted">Currency</span>
                          <span className="text-body-md font-bold">{selectedAccountDetails?.currency}</span>
                        </div>
                        <div className="flex items-center justify-between border-b border-border-slate pb-4">
                          <span className="text-label-md text-text-muted">Status</span>
                          {getStatusBadge(selectedAccountDetails?.status)}
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-label-md text-text-muted">Current Balance</span>
                          <span className="text-headline-md font-bold text-primary">{formatCurrency(balances[selectedAccount] || 0, selectedAccountDetails?.currency)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Summary Metrics */}
                    <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-border-slate hover:shadow-md hover:border-outline-variant transition-all overflow-hidden flex flex-col p-6 lg:col-span-6 h-full">
                      <h3 className="font-headline-md text-headline-md text-primary mb-6">Summary Metrics</h3>
                      <div className="flex-1 flex flex-col justify-center gap-6">
                          <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-lg">
                              <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
                                      <span className="material-symbols-outlined">arrow_downward</span>
                                  </div>
                                  <div>
                                      <p className="text-label-sm text-text-muted uppercase tracking-wider">Total Credit</p>
                                      <p className="text-headline-md font-bold text-primary">{formatCurrency(totalCredit, selectedAccountDetails?.currency)}</p>
                                  </div>
                              </div>
                          </div>
                          <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-lg">
                              <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-danger-red/10 flex items-center justify-center text-danger-red">
                                      <span className="material-symbols-outlined">arrow_upward</span>
                                  </div>
                                  <div>
                                      <p className="text-label-sm text-text-muted uppercase tracking-wider">Total Debit</p>
                                      <p className="text-headline-md font-bold text-primary">{formatCurrency(totalDebit, selectedAccountDetails?.currency)}</p>
                                  </div>
                              </div>
                          </div>
                      </div>
                    </div>
                  </div>

                  {/* Download PDF Card */}
                  <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-border-slate p-6 flex flex-col md:flex-row items-end md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-headline-sm font-bold text-on-surface mb-1">Download Statement</h3>
                      <p className="text-body-sm text-text-muted">Export a PDF statement for a specific date range.</p>
                      {pdfError && <p className="text-danger-red text-label-sm mt-2 flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">error</span>{pdfError}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                      <div className="flex flex-col">
                        <label className="text-label-sm text-text-muted mb-1">From</label>
                        <input type="date" className="bg-surface-container-low border border-border-slate rounded-lg px-3 py-2 text-body-sm focus:outline-none" value={pdfFromDate} onChange={e => setPdfFromDate(e.target.value)} />
                      </div>
                      <div className="flex flex-col">
                        <label className="text-label-sm text-text-muted mb-1">To</label>
                        <input type="date" className="bg-surface-container-low border border-border-slate rounded-lg px-3 py-2 text-body-sm focus:outline-none" value={pdfToDate} onChange={e => setPdfToDate(e.target.value)} />
                      </div>
                      <button onClick={handleDownloadPDF} disabled={isDownloadingPDF} className="bg-secondary text-white px-4 py-2 mt-5 rounded-lg text-label-md flex items-center gap-2 hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-sm">
                        <span className="material-symbols-outlined text-[20px]">{isDownloadingPDF ? 'hourglass_empty' : 'download'}</span>
                        {isDownloadingPDF ? 'Generating...' : 'Export'}
                      </button>
                    </div>
                  </div>

                  {/* Bottom Section: Transaction Table */}
                  <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-border-slate overflow-hidden">
                    {isLoadingTransactions ? (
                      <div className="p-12 text-center text-on-surface-variant">
                        <span className="animate-pulse-glow">Loading transactions...</span>
                      </div>
                    ) : transactions.length === 0 ? (
                      <div className="p-12 text-center text-on-surface-variant flex flex-col items-center justify-center">
                        <span className="material-symbols-outlined text-[48px] text-outline-variant mb-4 block">
                          receipt_long
                        </span>
                        <p className="text-headline-md text-on-surface mb-2">No transactions</p>
                        <p className="text-body-sm text-text-muted">
                          This account hasn't made any transactions yet.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead className="bg-surface-container-low border-b border-border-slate">
                            <tr>
                              <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant">Date</th>
                              <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant">From A/C</th>
                              <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant">To A/C</th>
                              <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant text-right">Amount</th>
                              <th className="px-6 py-4 text-label-sm uppercase tracking-wider text-on-surface-variant text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-slate">
                            {transactions.map(tx => {
                              const accCurrency = selectedAccountDetails?.currency || 'INR';
                              return (
                              <tr key={tx._id} className="hover:bg-surface/50 transition-colors">
                                <td className="px-6 py-4 text-body-sm whitespace-nowrap text-on-surface">
                                  {new Date(tx.createdAt || parseInt(tx._id.substring(0,8), 16)*1000).toLocaleDateString('en-IN', {
                                    year: 'numeric', month: 'short', day: 'numeric',
                                    hour: '2-digit', minute: '2-digit'
                                  })}
                                </td>
                                <td className="px-6 py-4 text-body-sm font-mono text-on-surface-variant">
                                  {tx.fromAccount?._id || tx.fromAccount || 'N/A'}
                                </td>
                                <td className="px-6 py-4 text-body-sm font-mono text-on-surface-variant">
                                  {tx.toAccount?._id || tx.toAccount || 'N/A'}
                                </td>
                                <td className="px-6 py-4 text-body-md font-medium text-right whitespace-nowrap text-on-surface">
                                  {formatCurrency(tx.amount, accCurrency)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                  {getStatusBadge(tx.status)}
                                </td>
                              </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : activeTab === 'staff' ? (
            <div className="max-w-[1280px] mx-auto w-full animate-fade-in grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Page Header */}
              <div className="col-span-12 mb-2">
                <h1 className="text-headline-xl font-bold text-primary mb-2">Cash Deposit</h1>
                <p className="text-body-md text-text-muted">Staff / Admin System Action</p>
              </div>

              {/* Warning Banner */}
              <div className="col-span-12 bg-[#FEF3C7] border-l-4 border-warning-amber p-4 rounded-r-lg flex gap-3 items-start shadow-sm">
                <span className="material-symbols-outlined text-warning-amber">warning</span>
                <div>
                  <h3 className="font-label-md text-label-md text-[#92400E]">Admin tool: Use only for verified physical cash deposits.</h3>
                  <p className="font-body-sm text-[#B45309] mt-1">This action injects system credits (Role: SystemUser) directly into a target account and is irreversible without supervisor approval.</p>
                </div>
              </div>

              {/* Deposit Form (Left Column, 5 cols) */}
              <div className="col-span-12 lg:col-span-5 bg-surface-container-lowest rounded-xl border border-border-slate p-6 shadow-sm h-fit">
                {depositError && (
                  <div className="bg-danger-red/10 border border-danger-red text-danger-red p-3 rounded-lg mb-4 text-body-sm flex gap-2 items-center">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    {depositError}
                  </div>
                )}
                
                {depositSuccess && (
                  <div className="bg-success-green/10 border border-success-green text-success-green p-3 rounded-lg mb-4 text-body-sm flex gap-2 items-center">
                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                    {depositSuccess}
                  </div>
                )}
                <form className="space-y-6" onSubmit={handleDeposit}>
                  <div>
                    <label className="block font-label-md text-on-surface mb-2" htmlFor="toAccount">Target Account ID</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">account_balance_wallet</span>
                      <input 
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-border-slate bg-surface-container-lowest text-on-surface focus:outline-none staff-mode-ring transition-colors" 
                        id="toAccount" 
                        value={depositToAccount}
                        onChange={(e) => setDepositToAccount(e.target.value)}
                        placeholder="e.g. ACC-8472-910" 
                        required 
                        type="text" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-label-md text-on-surface mb-2" htmlFor="amount">Deposit Amount</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">attach_money</span>
                      <input 
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-border-slate bg-surface-container-lowest text-on-surface font-mono text-xl focus:outline-none staff-mode-ring transition-colors" 
                        id="amount" 
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        min="0.01" 
                        placeholder="0.00" 
                        required 
                        step="0.01" 
                        type="number" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-label-md text-on-surface mb-2" htmlFor="reference">Reference / Note (Optional)</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-3 text-text-muted">notes</span>
                      <textarea 
                        className="w-full pl-10 pr-4 py-3 rounded-lg border border-border-slate bg-surface-container-lowest text-on-surface focus:outline-none staff-mode-ring transition-colors" 
                        id="reference" 
                        value={depositReference}
                        onChange={(e) => setDepositReference(e.target.value)}
                        placeholder="e.g. Teller deposit #445" 
                        rows="2"
                      ></textarea>
                    </div>
                  </div>
                  <button 
                    disabled={isDepositing}
                    className="w-full staff-mode-accent text-white font-label-md py-3 px-4 rounded-lg hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 shadow-card" 
                    type="submit"
                  >
                    <span className="material-symbols-outlined">payments</span>
                    {isDepositing ? 'Processing...' : 'Execute System Deposit'}
                  </button>
                </form>
              </div>

              {/* Recent Deposits (Right Column, 7 cols) */}
              <div className="col-span-12 lg:col-span-7 bg-surface-container-lowest rounded-xl border border-border-slate shadow-sm overflow-hidden flex flex-col h-[600px]">
                <div className="p-6 border-b border-border-slate bg-surface-container-low flex justify-between items-center">
                  <h2 className="text-headline-md font-bold text-primary">Recent System Deposits</h2>
                </div>
                <div className="flex-1 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface sticky top-0 border-b border-border-slate z-10">
                      <tr>
                        <th className="text-label-sm text-text-muted uppercase py-3 px-6">STATUS</th>
                        <th className="text-label-sm text-text-muted uppercase py-3 px-6">ACCOUNT ID</th>
                        <th className="text-label-sm text-text-muted uppercase py-3 px-6">TIME</th>
                        <th className="text-label-sm text-text-muted uppercase py-3 px-6 text-right">AMOUNT</th>
                      </tr>
                    </thead>
                    <tbody className="text-body-md text-on-surface divide-y divide-border-slate bg-surface-container-lowest">
                      {systemDeposits.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="py-12 text-center text-on-surface-variant">
                            <p>No recent system deposits.</p>
                          </td>
                        </tr>
                      ) : (
                        systemDeposits.slice(0, 15).map(tx => (
                          <tr key={tx._id} className="hover:bg-surface-container-high transition-colors">
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-success-green" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                                <span className="bg-[#D1FAE5] text-[#065F46] font-label-sm px-2 py-0.5 rounded-md">{tx.status === 'COMPLETED' ? 'CLEARED' : tx.status}</span>
                              </div>
                            </td>
                            <td className="py-4 px-6 font-mono text-label-md">
                              {tx.toAccount?._id || tx.toAccount || 'Unknown'}
                            </td>
                            <td className="py-4 px-6 text-text-muted whitespace-nowrap">
                              {new Date(tx.createdAt || parseInt(tx._id.substring(0,8), 16)*1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="py-4 px-6 text-right font-bold text-label-md staff-mode-text whitespace-nowrap">
                              +{formatCurrency(tx.amount, 'INR')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}