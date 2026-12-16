from fastapi import APIRouter, HTTPException

from feature.model.upload_model import UploadRequest, UploadSummary
from feature.service.upload_service import UploadService

router = APIRouter()

@router.post("/feature/upload", response_model=UploadSummary)
async def upload_feature_file(request: UploadRequest):
    # csv·xls·xlsx 업로드: 검사·요약·저장(backend/launcher/feature/data)은 서비스가 하고, 잘못된 파일(ValueError)은 400으로 돌려준다
    try:
        return UploadService().summarize_csv(request.filename, request.data)
    except ValueError as error:
        raise HTTPException(400, str(error)) from error
