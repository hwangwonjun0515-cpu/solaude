from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
 
FRONTEND_ORIGINS = ["http://127.0.0.1:3000", "http://localhost:3000", "https://solaude.com", "https://www.solaude.com"]
COOKIE = "naebiseo_access"
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.get("/")
def root():
    return {"service": "persona", "status": "ok"}