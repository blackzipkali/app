import React, { useState, useEffect } from "react";
import axios from "axios";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { Card } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Textarea } from "./components/ui/textarea";
import { Badge } from "./components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from "./components/ui/dialog";
import { toast } from "./hooks/use-toast";
import { Toaster } from "./components/ui/toaster";
import { 
  Upload, DollarSign, ArrowUpCircle, ArrowDownCircle, Settings, Users, 
  BarChart3, Menu, X, Home, CheckCircle, XCircle, Clock, FileText, 
  Shield, Key, CreditCard, Database, ChevronDown, ChevronRight,
  TrendingUp, TrendingDown, AlertCircle
} from "lucide-react";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Sidebar Component
const Sidebar = ({ isOpen, toggleSidebar }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState({});

  const toggleMenu = (menuKey) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  const menuItems = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      icon: Home,
      path: '/dashboard'
    },
    {
      key: 'deposits',
      label: 'Yatırım İşlemleri',
      icon: ArrowUpCircle,
      subItems: [
        { key: 'deposits-success', label: 'Başarılı', path: '/deposits/approved', icon: CheckCircle },
        { key: 'deposits-failed', label: 'Başarısız', path: '/deposits/rejected', icon: XCircle },
        { key: 'deposits-processing', label: 'İşleme Alınan', path: '/deposits/processing', icon: Clock }
      ]
    },
    {
      key: 'withdrawals',
      label: 'Çekim İşlemleri',
      icon: ArrowDownCircle,
      subItems: [
        { key: 'withdrawals-success', label: 'Başarılı', path: '/withdrawals/approved', icon: CheckCircle },
        { key: 'withdrawals-failed', label: 'Başarısız', path: '/withdrawals/rejected', icon: XCircle },
        { key: 'withdrawals-processing', label: 'İşleme Alınan', path: '/withdrawals/processing', icon: Clock }
      ]
    },
    {
      key: 'reports',
      label: 'Raporlamalar',
      icon: BarChart3,
      subItems: [
        { key: 'reports-daily', label: 'Günlük', path: '/reports/daily', icon: FileText },
        { key: 'reports-monthly', label: 'Aylık', path: '/reports/monthly', icon: FileText },
        { key: 'reports-yearly', label: 'Yıllık', path: '/reports/yearly', icon: FileText }
      ]
    },
    {
      key: 'users',
      label: 'Kullanıcılar',
      icon: Users,
      path: '/users'
    },
    {
      key: 'settings',
      label: 'Kullanıcı Ayarları',
      icon: Settings,
      subItems: [
        { key: 'settings-password', label: 'Şifre Değiştir', path: '/settings/password', icon: Key },
        { key: 'settings-2fa', label: '2FA Doğrulama', path: '/settings/2fa', icon: Shield }
      ]
    },
    {
      key: 'integrations',
      label: 'Entegrasyonlar',
      icon: CreditCard,
      subItems: [
        { key: 'integrations-transfer', label: 'Havale', path: '/integrations/transfer', icon: ArrowUpCircle },
        { key: 'integrations-card', label: 'Kredi Kartı', path: '/integrations/card', icon: CreditCard },
        { key: 'integrations-wallet', label: 'Sanal Cüzdanlar', path: '/integrations/wallet', icon: DollarSign }
      ]
    },
    {
      key: 'system',
      label: 'Sistem Bilgileri',
      icon: Database,
      path: '/system'
    }
  ];

  const renderMenuItem = (item) => {
    const isActive = location.pathname === item.path;
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const isExpanded = expandedMenus[item.key];
    const IconComponent = item.icon;

    return (
      <div key={item.key} className="mb-1">
        <div
          className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
            isActive ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600' : 'text-gray-700 hover:bg-gray-50'
          }`}
          onClick={() => {
            if (hasSubItems) {
              toggleMenu(item.key);
            } else {
              navigate(item.path);
            }
          }}
        >
          <div className="flex items-center space-x-3">
            <IconComponent className="w-5 h-5" />
            <span className="text-sm font-medium">{item.label}</span>
          </div>
          {hasSubItems && (
            isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
          )}
        </div>
        
        {hasSubItems && isExpanded && (
          <div className="ml-4 mt-2 space-y-1">
            {item.subItems.map(subItem => {
              const isSubActive = location.pathname === subItem.path;
              const SubIcon = subItem.icon;
              
              return (
                <div
                  key={subItem.key}
                  className={`flex items-center space-x-3 p-2 rounded-lg cursor-pointer transition-colors ${
                    isSubActive ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                  onClick={() => navigate(subItem.path)}
                >
                  <SubIcon className="w-4 h-4" />
                  <span className="text-sm">{subItem.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={toggleSidebar}
        />
      )}
      
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-full bg-white shadow-lg z-50 transition-transform duration-300 w-80 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } lg:translate-x-0 lg:static lg:z-0`}>
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800">Banka Sistemi</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className="lg:hidden"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Menu Items */}
        <div className="p-4 space-y-2 overflow-y-auto h-full pb-20">
          {menuItems.map(renderMenuItem)}
        </div>
      </div>
    </>
  );
};

// Header Component
const Header = ({ toggleSidebar }) => {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className="lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-gray-800">Admin Paneli</h1>
        </div>
        
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="sm">
            <Users className="w-4 h-4 mr-2" />
            Admin
          </Button>
        </div>
      </div>
    </header>
  );
};

// Dashboard Page Component
const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      toast({
        title: "Hata!",
        description: "İstatistikler yüklenirken hata oluştu",
        className: "bg-red-50 border-red-200 text-red-800",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-600">Yükleniyor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Dashboard</h2>
        <p className="text-gray-600">Sistem genel durumu ve istatistikleri</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Toplam Kullanıcı</p>
              <p className="text-2xl font-bold">{stats?.total_users || 0}</p>
            </div>
            <Users className="w-8 h-8 text-blue-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-r from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Toplam Yatırım</p>
              <p className="text-2xl font-bold">₺{stats?.total_deposits?.toLocaleString() || 0}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Toplam Çekim</p>
              <p className="text-2xl font-bold">₺{stats?.total_withdrawals?.toLocaleString() || 0}</p>
            </div>
            <TrendingDown className="w-8 h-8 text-orange-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-r from-purple-500 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Başarı Oranı</p>
              <p className="text-2xl font-bold">%{stats?.successful_rate || 0}</p>
            </div>
            <BarChart3 className="w-8 h-8 text-purple-200" />
          </div>
        </Card>
      </div>

      {/* Transaction Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 border-yellow-200 bg-yellow-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-700 text-sm font-medium">Bekleyen İşlemler</p>
              <p className="text-2xl font-bold text-yellow-800">{stats?.pending_transactions || 0}</p>
            </div>
            <Clock className="w-8 h-8 text-yellow-600" />
          </div>
        </Card>

        <Card className="p-6 border-green-200 bg-green-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-700 text-sm font-medium">Onaylanan İşlemler</p>
              <p className="text-2xl font-bold text-green-800">{stats?.approved_transactions || 0}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
        </Card>

        <Card className="p-6 border-red-200 bg-red-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-700 text-sm font-medium">Reddedilen İşlemler</p>
              <p className="text-2xl font-bold text-red-800">{stats?.rejected_transactions || 0}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
        </Card>

        <Card className="p-6 border-blue-200 bg-blue-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-700 text-sm font-medium">İşleme Alınan</p>
              <p className="text-2xl font-bold text-blue-800">{stats?.processing_transactions || 0}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-blue-600" />
          </div>
        </Card>
      </div>

      {/* Daily/Monthly Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Günlük İstatistikler</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Bugünkü İşlemler</span>
              <span className="font-semibold">{stats?.daily_transactions || 0}</span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Aylık İstatistikler</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Bu Ayki İşlemler</span>
              <span className="font-semibold">{stats?.monthly_transactions || 0}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

// Transaction List Component
const TransactionList = ({ status, type, title }) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, [status, type]);

  const fetchTransactions = async () => {
    try {
      let url = `${API}/transactions`;
      const params = new URLSearchParams();
      
      if (status) params.append('status', status);
      if (type) params.append('transaction_type', type);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await axios.get(url);
      setTransactions(response.data);
    } catch (error) {
      toast({
        title: "Hata!",
        description: "İşlemler yüklenirken hata oluştu",
        className: "bg-red-50 border-red-200 text-red-800",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (transactionId, newStatus) => {
    try {
      await axios.put(`${API}/transactions/${transactionId}`, { status: newStatus });
      toast({
        title: "Başarılı!",
        description: "İşlem durumu güncellendi",
        className: "bg-green-50 border-green-200 text-green-800",
      });
      fetchTransactions();
    } catch (error) {
      toast({
        title: "Hata!",
        description: "Durum güncellenirken hata oluştu",
        className: "bg-red-50 border-red-200 text-red-800",
      });
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
      approved: "bg-green-100 text-green-800 border-green-200",
      rejected: "bg-red-100 text-red-800 border-red-200",
      processing: "bg-blue-100 text-blue-800 border-blue-200",
      completed: "bg-green-100 text-green-800 border-green-200",
      failed: "bg-red-100 text-red-800 border-red-200"
    };
    
    const labels = {
      pending: "Bekliyor",
      approved: "Onaylandı",
      rejected: "Reddedildi",
      processing: "İşleme Alındı",
      completed: "Tamamlandı",
      failed: "Başarısız"
    };
    
    return (
      <Badge className={styles[status] || styles.pending}>
        {labels[status] || status}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-600">Yükleniyor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">{title}</h2>
        <p className="text-gray-600">İşlem listesi ve yönetimi</p>
      </div>

      <Card className="bg-white shadow-lg border-0">
        <div className="p-6">
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Henüz işlem bulunmuyor.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Tip</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Kullanıcı</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Tutar</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Durum</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Tarih</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center">
                          {transaction.type === 'deposit' ? 
                            <ArrowUpCircle className="w-4 h-4 text-green-600 mr-2" /> : 
                            <ArrowDownCircle className="w-4 h-4 text-orange-600 mr-2" />
                          }
                          <span>{transaction.type === 'deposit' ? 'Yatırım' : 'Çekim'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-gray-800">{transaction.user_name}</p>
                          <p className="text-sm text-gray-600">{transaction.user_email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-gray-800">₺{transaction.amount}</span>
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(transaction.status)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-gray-600">
                          {new Date(transaction.created_at).toLocaleDateString('tr-TR')}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {transaction.status === 'pending' && (
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={() => updateStatus(transaction.id, 'approved')}
                              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 text-xs"
                            >
                              Onayla
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => updateStatus(transaction.id, 'rejected')}
                              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 text-xs"
                            >
                              Reddet
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

// Layout Component
const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-0">
        <Header toggleSidebar={toggleSidebar} />
        
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

// Placeholder Components
const ComingSoon = ({ title }) => (
  <div className="p-6">
    <div className="text-center py-20">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">{title}</h2>
      <p className="text-gray-600">Bu özellik yakında gelecek...</p>
    </div>
  </div>
);

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={
            <Layout>
              <DashboardPage />
            </Layout>
          } />
          <Route path="/dashboard" element={
            <Layout>
              <DashboardPage />
            </Layout>
          } />
          
          {/* Deposit Routes */}
          <Route path="/deposits/approved" element={
            <Layout>
              <TransactionList status="approved" type="deposit" title="Başarılı Yatırım İşlemleri" />
            </Layout>
          } />
          <Route path="/deposits/rejected" element={
            <Layout>
              <TransactionList status="rejected" type="deposit" title="Başarısız Yatırım İşlemleri" />
            </Layout>
          } />
          <Route path="/deposits/processing" element={
            <Layout>
              <TransactionList status="processing" type="deposit" title="İşleme Alınan Yatırım İşlemleri" />
            </Layout>
          } />
          
          {/* Withdrawal Routes */}
          <Route path="/withdrawals/approved" element={
            <Layout>
              <TransactionList status="approved" type="withdraw" title="Başarılı Çekim İşlemleri" />
            </Layout>
          } />
          <Route path="/withdrawals/rejected" element={
            <Layout>
              <TransactionList status="rejected" type="withdraw" title="Başarısız Çekim İşlemleri" />
            </Layout>
          } />
          <Route path="/withdrawals/processing" element={
            <Layout>
              <TransactionList status="processing" type="withdraw" title="İşleme Alınan Çekim İşlemleri" />
            </Layout>
          } />
          
          {/* Report Routes */}
          <Route path="/reports/daily" element={<Layout><ComingSoon title="Günlük Raporlar" /></Layout>} />
          <Route path="/reports/monthly" element={<Layout><ComingSoon title="Aylık Raporlar" /></Layout>} />
          <Route path="/reports/yearly" element={<Layout><ComingSoon title="Yıllık Raporlar" /></Layout>} />
          
          {/* User Management */}
          <Route path="/users" element={<Layout><ComingSoon title="Kullanıcı Yönetimi" /></Layout>} />
          
          {/* Settings */}
          <Route path="/settings/password" element={<Layout><ComingSoon title="Şifre Değiştir" /></Layout>} />
          <Route path="/settings/2fa" element={<Layout><ComingSoon title="2FA Doğrulama" /></Layout>} />
          
          {/* Integrations */}
          <Route path="/integrations/transfer" element={<Layout><ComingSoon title="Havale Entegrasyonu" /></Layout>} />
          <Route path="/integrations/card" element={<Layout><ComingSoon title="Kredi Kartı Entegrasyonu" /></Layout>} />
          <Route path="/integrations/wallet" element={<Layout><ComingSoon title="Sanal Cüzdan Entegrasyonu" /></Layout>} />
          
          {/* System */}
          <Route path="/system" element={<Layout><ComingSoon title="Sistem Bilgileri" /></Layout>} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;