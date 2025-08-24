from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException, Depends, status
from fastapi.staticfiles import StaticFiles
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import re
import shutil
import hashlib
import jwt
from collections import defaultdict


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create uploads directory
uploads_dir = ROOT_DIR / "uploads"
uploads_dir.mkdir(exist_ok=True)

# Serve uploaded files
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
SECRET_KEY = "your-secret-key-here"  # In production, use environment variable

# Enhanced Models
class UserRole(BaseModel):
    role_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str  # "admin", "user", "operator"
    permissions: List[str] = []

class UserModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    iban: str
    role: str = "user"  # "admin", "user", "operator"
    password_hash: Optional[str] = None
    is_active: bool = True
    two_factor_enabled: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_login: Optional[datetime] = None
    
class UserCreate(BaseModel):
    name: str
    email: str
    phone: str
    iban: str
    password: Optional[str] = None
    role: str = "user"

class UserLogin(BaseModel):
    email: str
    password: str

class TransactionStatus:
    PENDING = "pending"
    APPROVED = "approved" 
    REJECTED = "rejected"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

class TransactionModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    user_email: str
    type: str  # "deposit" or "withdraw"
    amount: float
    status: str = TransactionStatus.PENDING
    description: Optional[str] = None
    receipt_path: Optional[str] = None
    admin_notes: Optional[str] = None
    processed_by: Optional[str] = None  # admin user id
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    processed_at: Optional[datetime] = None

# Request Models
class DepositRequest(BaseModel):
    name: str
    email: str
    phone: str
    iban: str
    amount: float
    description: Optional[str] = None

class WithdrawRequest(BaseModel):
    email: str
    amount: float
    description: Optional[str] = None

class TransactionUpdate(BaseModel):
    status: str
    admin_notes: Optional[str] = None

class DashboardStats(BaseModel):
    total_users: int
    total_transactions: int
    total_deposits: float
    total_withdrawals: float
    pending_transactions: int
    approved_transactions: int
    rejected_transactions: int
    processing_transactions: int
    daily_transactions: int
    monthly_transactions: int
    successful_rate: float

class ReportFilter(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    period: str = "daily"  # daily, monthly, yearly
    transaction_type: Optional[str] = None  # deposit, withdraw
    status: Optional[str] = None

class SystemSettings(BaseModel):
    setting_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    key: str
    value: Any
    description: Optional[str] = None
    updated_by: str
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Utility functions
def validate_iban(iban: str) -> bool:
    """Validate Turkish IBAN"""
    iban = iban.replace(' ', '').upper()
    # Turkish IBAN format: TR + 2 check digits + 5 bank code + 17 account number = 26 characters total
    return bool(re.match(r'^TR\d{2}\d{5}\d{17}$', iban)) and len(iban) == 26

def hash_password(password: str) -> str:
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return hash_password(password) == hashed

def create_access_token(data: dict):
    """Create JWT access token"""
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm="HS256")
    return encoded_jwt

def send_mock_sms(to: str, message: str):
    """Mock SMS sending function"""
    logging.info(f"MOCK SMS to {to}: {message}")
    return True

def prepare_for_mongo(data):
    """Prepare data for MongoDB storage"""
    if isinstance(data.get('created_at'), datetime):
        data['created_at'] = data['created_at'].isoformat()
    if isinstance(data.get('updated_at'), datetime):
        data['updated_at'] = data['updated_at'].isoformat()
    if isinstance(data.get('processed_at'), datetime):
        data['processed_at'] = data['processed_at'].isoformat()
    if isinstance(data.get('last_login'), datetime):
        data['last_login'] = data['last_login'].isoformat()
    return data

def parse_from_mongo(item):
    """Parse data from MongoDB"""
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    if isinstance(item.get('updated_at'), str):
        item['updated_at'] = datetime.fromisoformat(item['updated_at'])
    if isinstance(item.get('processed_at'), str):
        item['processed_at'] = datetime.fromisoformat(item['processed_at'])
    if isinstance(item.get('last_login'), str):
        item['last_login'] = datetime.fromisoformat(item['last_login'])
    return item

# Routes
@api_router.get("/")
async def root():
    return {"message": "Banka Yönetim Sistemi API"}

# Dashboard Routes
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats():
    """Get dashboard statistics"""
    # Get total users
    total_users = await db.users.count_documents({})
    
    # Get transaction stats
    total_transactions = await db.transactions.count_documents({})
    
    # Get total amounts
    deposits = await db.transactions.find({"type": "deposit", "status": TransactionStatus.APPROVED}).to_list(None)
    withdrawals = await db.transactions.find({"type": "withdraw", "status": TransactionStatus.APPROVED}).to_list(None)
    
    total_deposits = sum(t.get('amount', 0) for t in deposits)
    total_withdrawals = sum(t.get('amount', 0) for t in withdrawals)
    
    # Get status counts
    pending_transactions = await db.transactions.count_documents({"status": TransactionStatus.PENDING})
    approved_transactions = await db.transactions.count_documents({"status": TransactionStatus.APPROVED})
    rejected_transactions = await db.transactions.count_documents({"status": TransactionStatus.REJECTED})
    processing_transactions = await db.transactions.count_documents({"status": TransactionStatus.PROCESSING})
    
    # Get daily/monthly counts
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    daily_transactions = await db.transactions.count_documents({
        "created_at": {"$gte": today.isoformat()}
    })
    
    month_start = today.replace(day=1)
    monthly_transactions = await db.transactions.count_documents({
        "created_at": {"$gte": month_start.isoformat()}
    })
    
    # Calculate success rate
    successful_rate = 0.0
    if total_transactions > 0:
        successful_rate = (approved_transactions / total_transactions) * 100
    
    return DashboardStats(
        total_users=total_users,
        total_transactions=total_transactions,
        total_deposits=total_deposits,
        total_withdrawals=total_withdrawals,
        pending_transactions=pending_transactions,
        approved_transactions=approved_transactions,
        rejected_transactions=rejected_transactions,
        processing_transactions=processing_transactions,
        daily_transactions=daily_transactions,
        monthly_transactions=monthly_transactions,
        successful_rate=round(successful_rate, 2)
    )

# Transaction Routes
@api_router.post("/deposit")
async def create_deposit(
    name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    iban: str = Form(...),
    amount: float = Form(...),
    description: str = Form(""),
    receipt: UploadFile = File(None)
):
    """Yatırım işlemi oluştur"""
    
    # IBAN doğrulama
    if not validate_iban(iban):
        raise HTTPException(status_code=400, detail="Geçersiz IBAN formatı")
    
    # Amount doğrulama
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Tutar 0'dan büyük olmalıdır")
    
    # Kullanıcıyı bul veya oluştur
    existing_user = await db.users.find_one({"email": email})
    
    if existing_user:
        user_data = existing_user
    else:
        user_data = UserModel(name=name, email=email, phone=phone, iban=iban).dict()
        await db.users.insert_one(prepare_for_mongo(user_data))
    
    # Makbuz dosyasını kaydet
    receipt_path = None
    if receipt:
        receipt_path = f"receipts/{uuid.uuid4()}_{receipt.filename}"
        receipt_full_path = uploads_dir / receipt_path
        receipt_full_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(receipt_full_path, "wb") as buffer:
            shutil.copyfileobj(receipt.file, buffer)
    
    # Transaction oluştur
    transaction = TransactionModel(
        user_id=user_data["id"],
        user_name=user_data["name"],
        user_email=user_data["email"],
        type="deposit",
        amount=amount,
        description=description,
        receipt_path=receipt_path
    )
    
    transaction_dict = prepare_for_mongo(transaction.dict())
    await db.transactions.insert_one(transaction_dict)
    
    # Mock SMS gönder
    send_mock_sms(
        to="+905XXXXXXXXX",  # Admin numarası
        message=f"Yeni yatırım talebi: {user_data['name']} - ₺{amount}"
    )
    
    return {"message": "Yatırım bildiriminiz alınmıştır", "transaction_id": transaction.id}

@api_router.post("/withdraw")
async def create_withdraw(request: WithdrawRequest):
    """Çekim işlemi oluştur"""
    
    # Amount doğrulama
    if request.amount <= 0:
        raise HTTPException(status_code=400, detail="Tutar 0'dan büyük olmalıdır")
    
    # Kullanıcıyı bul
    user = await db.users.find_one({"email": request.email})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    # Transaction oluştur
    transaction = TransactionModel(
        user_id=user["id"],
        user_name=user["name"],
        user_email=user["email"],
        type="withdraw",
        amount=request.amount,
        description=request.description
    )
    
    transaction_dict = prepare_for_mongo(transaction.dict())
    await db.transactions.insert_one(transaction_dict)
    
    # Mock SMS gönder
    send_mock_sms(
        to="+905XXXXXXXXX",  # Admin numarası
        message=f"Çekim talebi: {user['name']} - ₺{request.amount}"
    )
    
    return {"message": "Çekim talebiniz alınmıştır", "transaction_id": transaction.id}

@api_router.get("/transactions", response_model=List[TransactionModel])
async def get_transactions(
    status: Optional[str] = None,
    transaction_type: Optional[str] = None,
    limit: int = 100
):
    """Tüm işlemleri listele (filtreleme ile)"""
    filter_query = {}
    
    if status:
        filter_query["status"] = status
    if transaction_type:
        filter_query["type"] = transaction_type
    
    transactions = await db.transactions.find(filter_query).sort("created_at", -1).limit(limit).to_list(None)
    return [TransactionModel(**parse_from_mongo(tx)) for tx in transactions]

@api_router.get("/transactions/by-status/{status}", response_model=List[TransactionModel])
async def get_transactions_by_status(status: str):
    """Duruma göre işlemleri listele"""
    valid_statuses = [TransactionStatus.PENDING, TransactionStatus.APPROVED, TransactionStatus.REJECTED, 
                     TransactionStatus.PROCESSING, TransactionStatus.COMPLETED, TransactionStatus.FAILED]
    
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Geçersiz durum")
    
    transactions = await db.transactions.find({"status": status}).sort("created_at", -1).to_list(None)
    return [TransactionModel(**parse_from_mongo(tx)) for tx in transactions]

@api_router.put("/transactions/{transaction_id}")
async def update_transaction_status(transaction_id: str, update: TransactionUpdate):
    """İşlem durumunu güncelle"""
    
    valid_statuses = [TransactionStatus.PENDING, TransactionStatus.APPROVED, TransactionStatus.REJECTED, 
                     TransactionStatus.PROCESSING, TransactionStatus.COMPLETED, TransactionStatus.FAILED]
    
    if update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Geçersiz durum")
    
    update_data = {
        "status": update.status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if update.admin_notes:
        update_data["admin_notes"] = update.admin_notes
    
    if update.status in [TransactionStatus.APPROVED, TransactionStatus.REJECTED, TransactionStatus.COMPLETED, TransactionStatus.FAILED]:
        update_data["processed_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.transactions.update_one(
        {"id": transaction_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="İşlem bulunamadı")
    
    return {"message": "İşlem durumu güncellendi"}

# User Management Routes
@api_router.get("/users", response_model=List[UserModel])
async def get_users():
    """Kullanıcıları listele"""
    users = await db.users.find().to_list(None)
    return [UserModel(**parse_from_mongo(user)) for user in users]

@api_router.post("/users", response_model=UserModel)
async def create_user(user: UserCreate):
    """Yeni kullanıcı oluştur"""
    # Email kontrolü
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Bu email zaten kullanımda")
    
    # IBAN doğrulama
    if not validate_iban(user.iban):
        raise HTTPException(status_code=400, detail="Geçersiz IBAN formatı")
    
    user_data = UserModel(**user.dict())
    if user.password:
        user_data.password_hash = hash_password(user.password)
    
    user_dict = prepare_for_mongo(user_data.dict())
    await db.users.insert_one(user_dict)
    
    return user_data

# Reports Routes
@api_router.post("/reports/generate")
async def generate_report(filter_data: ReportFilter):
    """Rapor oluştur"""
    query = {}
    
    # Date filtering
    if filter_data.start_date:
        start = datetime.fromisoformat(filter_data.start_date)
        query["created_at"] = {"$gte": start.isoformat()}
    
    if filter_data.end_date:
        end = datetime.fromisoformat(filter_data.end_date)
        if "created_at" in query:
            query["created_at"]["$lte"] = end.isoformat()
        else:
            query["created_at"] = {"$lte": end.isoformat()}
    
    # Type filtering
    if filter_data.transaction_type:
        query["type"] = filter_data.transaction_type
    
    # Status filtering
    if filter_data.status:
        query["status"] = filter_data.status
    
    transactions = await db.transactions.find(query).to_list(None)
    
    # Group by period
    grouped_data = defaultdict(lambda: {"count": 0, "amount": 0, "transactions": []})
    
    for tx in transactions:
        created_at = datetime.fromisoformat(tx["created_at"]) if isinstance(tx["created_at"], str) else tx["created_at"]
        
        if filter_data.period == "daily":
            key = created_at.strftime("%Y-%m-%d")
        elif filter_data.period == "monthly":
            key = created_at.strftime("%Y-%m")
        else:  # yearly
            key = created_at.strftime("%Y")
        
        grouped_data[key]["count"] += 1
        grouped_data[key]["amount"] += tx.get("amount", 0)
        grouped_data[key]["transactions"].append(tx)
    
    return dict(grouped_data)

# System Settings Routes
@api_router.get("/system/settings")
async def get_system_settings():
    """Sistem ayarlarını getir"""
    settings = await db.settings.find().to_list(None)
    return settings

@api_router.post("/system/settings")
async def update_system_setting(setting: SystemSettings):
    """Sistem ayarını güncelle"""
    setting_dict = prepare_for_mongo(setting.dict())
    await db.settings.replace_one(
        {"key": setting.key},
        setting_dict,
        upsert=True
    )
    return {"message": "Ayar güncellendi"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Create missing request models
class DepositRequest(BaseModel):
    name: str
    email: str
    phone: str
    iban: str
    amount: float
    description: Optional[str] = None

class WithdrawRequest(BaseModel):
    email: str
    amount: float
    description: Optional[str] = None