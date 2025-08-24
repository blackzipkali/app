from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import re
import shutil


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


# Models
class UserModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    iban: str
    
class UserCreate(BaseModel):
    name: str
    email: str
    phone: str
    iban: str

class TransactionModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    user_email: str
    type: str  # "deposit" or "withdraw"
    amount: float
    status: str = "pending"  # "pending", "approved", "rejected"
    description: Optional[str] = None
    receipt_path: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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


# Utility functions
def validate_iban(iban: str) -> bool:
    """Validate Turkish IBAN"""
    iban = iban.replace(' ', '').upper()
    # Turkish IBAN format: TR + 2 check digits + 5 bank code + 16 account number = 26 characters total
    return bool(re.match(r'^TR\d{2}\d{5}\d{17}$', iban)) and len(iban) == 26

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
    return data

def parse_from_mongo(item):
    """Parse data from MongoDB"""
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    if isinstance(item.get('updated_at'), str):
        item['updated_at'] = datetime.fromisoformat(item['updated_at'])
    return item


# Routes
@api_router.get("/")
async def root():
    return {"message": "Banka Uygulaması API"}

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
        await db.users.insert_one(user_data)
    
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
async def get_transactions():
    """Tüm işlemleri listele (Admin paneli için)"""
    transactions = await db.transactions.find().sort("created_at", -1).to_list(1000)
    return [TransactionModel(**parse_from_mongo(tx)) for tx in transactions]

@api_router.put("/transactions/{transaction_id}")
async def update_transaction_status(transaction_id: str, update: TransactionUpdate):
    """İşlem durumunu güncelle (Admin paneli için)"""
    
    if update.status not in ["pending", "approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Geçersiz durum")
    
    result = await db.transactions.update_one(
        {"id": transaction_id},
        {
            "$set": {
                "status": update.status,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="İşlem bulunamadı")
    
    return {"message": "İşlem durumu güncellendi"}

@api_router.get("/users", response_model=List[UserModel])
async def get_users():
    """Kullanıcıları listele"""
    users = await db.users.find().to_list(1000)
    return [UserModel(**user) for user in users]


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