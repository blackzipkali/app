import React, { useState, useEffect } from "react";
import axios from "axios";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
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
import { Upload, DollarSign, ArrowUpCircle, ArrowDownCircle, Settings, Users } from "lucide-react";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Ana sayfa bileşeni
const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            💰 Banka İşlem Sistemi
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Güvenli ve hızlı para yatırma ve çekme işlemlerinizi gerçekleştirin
          </p>
        </div>

        {/* Ana işlem kartları */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mb-12">
          <Card className="p-8 hover:shadow-lg transition-shadow bg-white border-0 shadow-md">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowUpCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-3">Para Yatırma</h3>
              <p className="text-gray-600 mb-6">
                Hesabınıza para yatırın, makbuzunuzu yükleyin ve onay bekleyin
              </p>
              <Button 
                onClick={() => navigate('/deposit')}
                className="w-full bg-green-600 hover:bg-green-700 text-white rounded-lg py-3"
              >
                Yatırım Yap
              </Button>
            </div>
          </Card>

          <Card className="p-8 hover:shadow-lg transition-shadow bg-white border-0 shadow-md">
            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowDownCircle className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-3">Para Çekme</h3>
              <p className="text-gray-600 mb-6">
                Hesabınızdan para çekmek için talepte bulunun
              </p>
              <Button 
                onClick={() => navigate('/withdraw')}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-lg py-3"
              >
                Çekim Talebi
              </Button>
            </div>
          </Card>
        </div>

        {/* Admin panel butonu */}
        <div className="text-center">
          <Button 
            onClick={() => navigate('/admin')}
            variant="outline"
            className="px-6 py-3 border-2 border-gray-300 hover:border-gray-400 text-gray-700"
          >
            <Settings className="w-4 h-4 mr-2" />
            Admin Paneli
          </Button>
        </div>
      </div>
    </div>
  );
};

// Para yatırma sayfası
const DepositPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    iban: '',
    amount: '',
    description: ''
  });
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);

  const validateIban = (iban) => {
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();
    return /^TR\d{2}\d{5}\d{17}$/.test(cleanIban) && cleanIban.length === 26;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Client-side IBAN validation
    if (!validateIban(formData.iban)) {
      toast({
        title: "Hata!",
        description: "Lütfen geçerli bir Türk IBAN'ı girin (26 karakter, TR ile başlamalı)",
        className: "bg-red-50 border-red-200 text-red-800",
      });
      return;
    }
    
    setLoading(true);

    try {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });
      if (receipt) {
        formDataToSend.append('receipt', receipt);
      }

      const response = await axios.post(`${API}/deposit`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      toast({
        title: "Başarılı!",
        description: response.data.message,
        className: "bg-green-50 border-green-200 text-green-800",
      });

      // Form sıfırlama
      setFormData({
        name: '',
        email: '',
        phone: '',
        iban: '',
        amount: '',
        description: ''
      });
      setReceipt(null);

    } catch (error) {
      toast({
        title: "Hata!",
        description: error.response?.data?.detail || "Bir hata oluştu",
        className: "bg-red-50 border-red-200 text-red-800",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Button 
            onClick={() => navigate('/')}
            variant="ghost"
            className="mb-6 text-gray-600 hover:text-gray-800"
          >
            ← Ana Sayfaya Dön
          </Button>

          <Card className="p-8 bg-white shadow-lg border-0">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowUpCircle className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Para Yatırma</h2>
              <p className="text-gray-600 mt-2">Hesabınıza para yatırmak için bilgilerinizi girin</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Ad Soyad</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="email">E-posta</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Telefon</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="amount">Tutar (₺)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    required
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="iban">IBAN</Label>
                <Input
                  id="iban"
                  value={formData.iban}
                  onChange={(e) => setFormData({...formData, iban: e.target.value})}
                  placeholder="TR1234567890123456789012345"
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Açıklama (Opsiyonel)</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="mt-1"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="receipt">Makbuz Yükle (Opsiyonel)</Label>
                <div className="mt-1">
                  <Input
                    id="receipt"
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setReceipt(e.target.files[0])}
                    className="cursor-pointer"
                  />
                </div>
                {receipt && (
                  <p className="text-sm text-gray-600 mt-2">
                    Seçilen dosya: {receipt.name}
                  </p>
                )}
              </div>

              <Button 
                type="submit" 
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg"
              >
                {loading ? 'Gönderiliyor...' : 'Yatırım Bildir'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

// Para çekme sayfası
const WithdrawPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    amount: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/withdraw`, {
        email: formData.email,
        amount: parseFloat(formData.amount),
        description: formData.description
      });

      toast({
        title: "Başarılı!",
        description: response.data.message,
        className: "bg-green-50 border-green-200 text-green-800",
      });

      // Form sıfırlama
      setFormData({
        email: '',
        amount: '',
        description: ''
      });

    } catch (error) {
      toast({
        title: "Hata!",
        description: error.response?.data?.detail || "Bir hata oluştu",
        className: "bg-red-50 border-red-200 text-red-800",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Button 
            onClick={() => navigate('/')}
            variant="ghost"
            className="mb-6 text-gray-600 hover:text-gray-800"
          >
            ← Ana Sayfaya Dön
          </Button>

          <Card className="p-8 bg-white shadow-lg border-0">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowDownCircle className="w-8 h-8 text-orange-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Para Çekme</h2>
              <p className="text-gray-600 mt-2">Hesabınızdan para çekmek için talepte bulunun</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="email">E-posta</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="amount">Çekilecek Tutar (₺)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="description">Açıklama (Opsiyonel)</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="mt-1"
                  rows={3}
                />
              </div>

              <Button 
                type="submit" 
                disabled={loading}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg"
              >
                {loading ? 'Gönderiliyor...' : 'Çekim Talebi Gönder'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

// Admin paneli sayfası
const AdminPage = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await axios.get(`${API}/transactions`);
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

  const updateStatus = async (transactionId, status) => {
    try {
      await axios.put(`${API}/transactions/${transactionId}`, { status });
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
      rejected: "bg-red-100 text-red-800 border-red-200"
    };
    
    const labels = {
      pending: "Bekliyor",
      approved: "Onaylandı",
      rejected: "Reddedildi"
    };
    
    return (
      <Badge className={styles[status]}>
        {labels[status]}
      </Badge>
    );
  };

  const getTypeIcon = (type) => {
    return type === 'deposit' ? 
      <ArrowUpCircle className="w-4 h-4 text-green-600" /> : 
      <ArrowDownCircle className="w-4 h-4 text-orange-600" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <Button 
            onClick={() => navigate('/')}
            variant="ghost"
            className="mb-6 text-gray-600 hover:text-gray-800"
          >
            ← Ana Sayfaya Dön
          </Button>

          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-800 mb-4">Admin Paneli</h1>
            <p className="text-gray-600">Tüm işlemleri görüntüleyin ve onaylayın</p>
          </div>
        </div>

        <Card className="bg-white shadow-lg border-0">
          <div className="p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
              <DollarSign className="w-5 h-5 mr-2" />
              İşlemler
            </h2>

            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-600">Yükleniyor...</p>
              </div>
            ) : transactions.length === 0 ? (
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
                            {getTypeIcon(transaction.type)}
                            <span className="ml-2">
                              {transaction.type === 'deposit' ? 'Yatırım' : 'Çekim'}
                            </span>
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
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/deposit" element={<DepositPage />} />
          <Route path="/withdraw" element={<WithdrawPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;