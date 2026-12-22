from fastapi import APIRouter

router = APIRouter(prefix="/feature")

@router.get("")
def feature():
    return {"message": "Feature endpoint"}