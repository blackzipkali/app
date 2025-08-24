import React, { useState, useEffect } from "react";
import axios from "axios";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { toast } from "../hooks/use-toast";
import { 
  BarChart3, Download, Calendar, Filter, TrendingUp, TrendingDown, 
  DollarSign, Users, FileText, ArrowUpCircle, ArrowDownCircle 
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ReportsPage = ({ period = "daily" }) => {
  const [reportData, setReportData] = useState({});
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    period: period,
    transaction_type: "",
    status: "",
    start_date: "",
    end_date: ""
  });

  useEffect(() => {
    generateReport();
  }, []);

  const generateReport = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/reports/generate`, filters);
      setReportData(response.data);
    } catch (error) {
      toast({
        title: "Hata!",
        description: "Rapor oluşturulurken hata oluştu",
        className: "bg-red-50 border-red-200 text-red-800",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const calculateTotals = () => {
    let totalAmount = 0;
    let totalCount = 0;
    let depositAmount = 0;
    let withdrawAmount = 0;
    let depositCount = 0;
    let withdrawCount = 0;

    Object.values(reportData).forEach(periodData => {
      totalAmount += periodData.amount || 0;
      totalCount += periodData.count || 0;
      
      periodData.transactions?.forEach(tx => {
        if (tx.type === 'deposit') {
          depositAmount += tx.amount || 0;
          depositCount += 1;
        } else if (tx.type === 'withdraw') {
          withdrawAmount += tx.amount || 0;
          withdrawCount += 1;
        }
      });
    });

    return {
      totalAmount,
      totalCount,
      depositAmount,
      withdrawAmount,
      depositCount,
      withdrawCount
    };
  };

  const totals = calculateTotals();

  const getPeriodLabel = () => {
    switch (period) {
      case 'daily': return 'Günlük Rapor';
      case 'monthly': return 'Aylık Rapor';
      case 'yearly': return 'Yıllık Rapor';
      default: return 'Rapor';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">{getPeriodLabel()}</h2>
        <p className="text-gray-600">Detaylı finansal raporlar ve analitikler</p>
      </div>

      {/* Filters */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <Filter className="w-5 h-5 mr-2" />
          Filtreler
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <Label htmlFor="period">Dönem</Label>
            <Select value={filters.period} onValueChange={(value) => handleFilterChange('period', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Dönem seçin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Günlük</SelectItem>
                <SelectItem value="monthly">Aylık</SelectItem>
                <SelectItem value="yearly">Yıllık</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="type">İşlem Tipi</Label>
            <Select value={filters.transaction_type} onValueChange={(value) => handleFilterChange('transaction_type', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Tümü" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="deposit">Yatırım</SelectItem>
                <SelectItem value="withdraw">Çekim</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="status">Durum</Label>
            <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Tümü" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="pending">Bekliyor</SelectItem>
                <SelectItem value="approved">Onaylandı</SelectItem>
                <SelectItem value="rejected">Reddedildi</SelectItem>
                <SelectItem value="processing">İşleme Alındı</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="start_date">Başlangıç</Label>
            <Input
              type="date"
              value={filters.start_date}
              onChange={(e) => handleFilterChange('start_date', e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="end_date">Bitiş</Label>
            <Input
              type="date"
              value={filters.end_date}
              onChange={(e) => handleFilterChange('end_date', e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <div className="flex space-x-4 mt-4">
          <Button onClick={generateReport} disabled={loading}>
            <BarChart3 className="w-4 h-4 mr-2" />
            {loading ? 'Oluşturuluyor...' : 'Rapor Oluştur'}
          </Button>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Excel İndir
          </Button>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Toplam İşlem</p>
              <p className="text-2xl font-bold">{totals.totalCount}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-r from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Toplam Yatırım</p>
              <p className="text-2xl font-bold">₺{totals.depositAmount.toLocaleString()}</p>
            </div>
            <ArrowUpCircle className="w-8 h-8 text-green-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Toplam Çekim</p>
              <p className="text-2xl font-bold">₺{totals.withdrawAmount.toLocaleString()}</p>
            </div>
            <ArrowDownCircle className="w-8 h-8 text-orange-200" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-r from-purple-500 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Net Bakiye</p>
              <p className="text-2xl font-bold">₺{(totals.depositAmount - totals.withdrawAmount).toLocaleString()}</p>
            </div>
            <DollarSign className="w-8 h-8 text-purple-200" />
          </div>
        </Card>
      </div>

      {/* Report Data Table */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Dönemsel Detaylar</h3>
        
        {loading ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Rapor yükleniyor...</p>
          </div>
        ) : Object.keys(reportData).length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Veri bulunamadı. Filtrelerinizi kontrol edin.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Dönem</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">İşlem Sayısı</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Toplam Tutar</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Ortalama</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Trend</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(reportData).map(([period, data], index) => {
                  const average = data.count > 0 ? (data.amount / data.count) : 0;
                  const prevData = Object.values(reportData)[index - 1];
                  const trend = prevData ? (data.amount > prevData.amount ? 'up' : 'down') : 'neutral';
                  
                  return (
                    <tr key={period} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-800">{period}</td>
                      <td className="py-3 px-4">{data.count}</td>
                      <td className="py-3 px-4">₺{data.amount.toLocaleString()}</td>
                      <td className="py-3 px-4">₺{average.toLocaleString()}</td>
                      <td className="py-3 px-4">
                        {trend === 'up' && <TrendingUp className="w-5 h-5 text-green-600" />}
                        {trend === 'down' && <TrendingDown className="w-5 h-5 text-red-600" />}
                        {trend === 'neutral' && <span className="text-gray-400">-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default ReportsPage;