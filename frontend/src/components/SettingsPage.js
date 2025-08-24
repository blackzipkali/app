import React, { useState } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { toast } from "../hooks/use-toast";
import { 
  Key, Shield, Bell, User, Save, Eye, EyeOff, Smartphone, 
  Mail, Lock, Settings, AlertCircle, CheckCircle, QrCode
} from "lucide-react";

const PasswordSettings = () => {
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const handlePasswordChange = async () => {
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast({
        title: "Hata!",
        description: "Yeni şifreler eşleşmiyor",
        className: "bg-red-50 border-red-200 text-red-800",
      });
      return;
    }

    if (passwords.newPassword.length < 6) {
      toast({
        title: "Hata!",
        description: "Şifre en az 6 karakter olmalıdır",
        className: "bg-red-50 border-red-200 text-red-800",
      });
      return;
    }

    // API call would go here
    toast({
      title: "Başarılı!",
      description: "Şifreniz başarıyla güncellendi",
      className: "bg-green-50 border-green-200 text-green-800",
    });

    setPasswords({
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    });
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
        <Key className="w-5 h-5 mr-2" />
        Şifre Değiştir
      </h3>
      
      <div className="space-y-4 max-w-md">
        <div>
          <Label htmlFor="current-password">Mevcut Şifre</Label>
          <div className="relative mt-1">
            <Input
              id="current-password"
              type={showPasswords.current ? "text" : "password"}
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({...passwords, currentPassword: e.target.value})}
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3"
              onClick={() => togglePasswordVisibility('current')}
            >
              {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="new-password">Yeni Şifre</Label>
          <div className="relative mt-1">
            <Input
              id="new-password"
              type={showPasswords.new ? "text" : "password"}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({...passwords, newPassword: e.target.value})}
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3"
              onClick={() => togglePasswordVisibility('new')}
            >
              {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="confirm-password">Yeni Şifre (Tekrar)</Label>
          <div className="relative mt-1">
            <Input
              id="confirm-password"
              type={showPasswords.confirm ? "text" : "password"}
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({...passwords, confirmPassword: e.target.value})}
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3"
              onClick={() => togglePasswordVisibility('confirm')}
            >
              {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <Button onClick={handlePasswordChange} className="w-full">
          <Save className="w-4 h-4 mr-2" />
          Şifreyi Güncelle
        </Button>
      </div>
    </Card>
  );
};

const TwoFactorSettings = () => {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [setupStep, setSetupStep] = useState(0); // 0: disabled, 1: setup, 2: enabled

  const enableTwoFactor = async () => {
    setSetupStep(1);
    // Generate QR code and backup codes
    toast({
      title: "2FA Kurulumu",
      description: "Authenticator uygulamanızla QR kodu tarayın",
      className: "bg-blue-50 border-blue-200 text-blue-800",
    });
  };

  const verifyAndEnable = async () => {
    if (verificationCode.length !== 6) {
      toast({
        title: "Hata!",
        description: "Doğrulama kodu 6 haneli olmalıdır",
        className: "bg-red-50 border-red-200 text-red-800",
      });
      return;
    }

    // Verify code with backend
    setTwoFactorEnabled(true);
    setSetupStep(2);
    setVerificationCode("");
    
    toast({
      title: "Başarılı!",
      description: "2FA başarıyla etkinleştirildi",
      className: "bg-green-50 border-green-200 text-green-800",
    });
  };

  const disableTwoFactor = async () => {
    setTwoFactorEnabled(false);
    setSetupStep(0);
    
    toast({
      title: "Başarılı!",
      description: "2FA devre dışı bırakıldı",
      className: "bg-yellow-50 border-yellow-200 text-yellow-800",
    });
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
        <Shield className="w-5 h-5 mr-2" />
        İki Faktörlü Kimlik Doğrulama (2FA)
      </h3>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">2FA Durumu</p>
            <p className="text-sm text-gray-600">
              {twoFactorEnabled ? "Etkin" : "Devre dışı"}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {twoFactorEnabled ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
            <Switch
              checked={twoFactorEnabled}
              onCheckedChange={twoFactorEnabled ? disableTwoFactor : enableTwoFactor}
            />
          </div>
        </div>

        {setupStep === 1 && (
          <div className="border-t pt-4">
            <div className="space-y-4">
              <div className="text-center">
                <QrCode className="w-32 h-32 mx-auto text-gray-400 mb-4" />
                <p className="text-sm text-gray-600">
                  Authenticator uygulamanızla bu QR kodu tarayın
                </p>
              </div>
              
              <div>
                <Label htmlFor="verification-code">Doğrulama Kodu</Label>
                <Input
                  id="verification-code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="6 haneli kod"
                  maxLength={6}
                  className="mt-1"
                />
              </div>
              
              <Button onClick={verifyAndEnable} className="w-full">
                <Shield className="w-4 h-4 mr-2" />
                2FA'yı Etkinleştir
              </Button>
            </div>
          </div>
        )}

        {setupStep === 2 && (
          <div className="border-t pt-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                <span className="text-sm font-medium text-green-800">
                  2FA başarıyla etkinleştirildi
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

const NotificationSettings = () => {
  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    smsNotifications: false,
    transactionAlerts: true,
    systemUpdates: false,
    marketingEmails: false
  });

  const handleNotificationChange = (key, value) => {
    setNotifications(prev => ({
      ...prev,
      [key]: value
    }));
    
    toast({
      title: "Başarılı!",
      description: "Bildirim ayarları güncellendi",
      className: "bg-green-50 border-green-200 text-green-800",
    });
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
        <Bell className="w-5 h-5 mr-2" />
        Bildirim Ayarları
      </h3>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">E-posta Bildirimleri</p>
            <p className="text-sm text-gray-600">Önemli güncellemeler ve bildirimler</p>
          </div>
          <Switch
            checked={notifications.emailNotifications}
            onCheckedChange={(value) => handleNotificationChange('emailNotifications', value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">SMS Bildirimleri</p>
            <p className="text-sm text-gray-600">Kritik güvenlik uyarıları</p>
          </div>
          <Switch
            checked={notifications.smsNotifications}
            onCheckedChange={(value) => handleNotificationChange('smsNotifications', value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">İşlem Uyarıları</p>
            <p className="text-sm text-gray-600">Para yatırma ve çekme işlemleri</p>
          </div>
          <Switch
            checked={notifications.transactionAlerts}
            onCheckedChange={(value) => handleNotificationChange('transactionAlerts', value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Sistem Güncellemeleri</p>
            <p className="text-sm text-gray-600">Platform güncellemeleri ve bakımlar</p>
          </div>
          <Switch
            checked={notifications.systemUpdates}
            onCheckedChange={(value) => handleNotificationChange('systemUpdates', value)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Pazarlama E-postaları</p>
            <p className="text-sm text-gray-600">Promosyonlar ve özel teklifler</p>
          </div>
          <Switch
            checked={notifications.marketingEmails}
            onCheckedChange={(value) => handleNotificationChange('marketingEmails', value)}
          />
        </div>
      </div>
    </Card>
  );
};

const SettingsPage = ({ type = "password" }) => {
  const getTitle = () => {
    switch (type) {
      case 'password': return 'Şifre Ayarları';
      case '2fa': return '2FA Ayarları';
      case 'notifications': return 'Bildirim Ayarları';
      default: return 'Kullanıcı Ayarları';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">{getTitle()}</h2>
        <p className="text-gray-600">Hesap güvenliğinizi ve tercihlerinizi yönetin</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(type === 'password' || type === 'all') && <PasswordSettings />}
        {(type === '2fa' || type === 'all') && <TwoFactorSettings />}
        {(type === 'notifications' || type === 'all') && <NotificationSettings />}
      </div>
    </div>
  );
};

export default SettingsPage;