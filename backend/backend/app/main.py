from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.recommender import recommend_gifts

app = FastAPI(
    title="NEWYEAR GIFT AI 2027",
    description="AI Powered Gift Recommendation System",
    version="1.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://newyear-gift-ai-2027.vercel.app",
        "https://newyear-gift-ai-2027-git-main-tushar5391.vercel.app",
        "https://newyear-gift-ai-2027-l2srs9xew-tushar5391.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class GiftRequest(BaseModel):
    relationship: str
    age_group: str
    interest: str
    budget: int


@app.get("/")
def home():
    return {
        "message": "Welcome to NEWYEAR GIFT AI 2027",
        "status": "Online"
    }


@app.get("/api/health")
def health():
    return {"status": "healthy"}


@app.post("/api/recommend")
def get_recommendations(data: GiftRequest):

    gifts = recommend_gifts(
        data.relationship,
        data.age_group,
        data.interest,
        data.budget
    )

    return {
        "success": True,
        "total": len(gifts),
        "recommendations": gifts
    }