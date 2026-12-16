from pydantic import BaseModel, Field


# POST /feature/upload 요청: 파일 이름과 base64로 인코딩한 파일 내용 (문의하기 첨부와 같은 방식)
class UploadRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=200)
    data: str = Field(min_length=1)


# 업로드한 csv·xls·xlsx의 열 하나: 이름, 빈 칸 수와 비율(%)
class UploadColumn(BaseModel):
    name: str
    missing_count: int
    missing_rate: float


# POST /feature/upload 응답: 저장한 파일 이름, 파일 요약과 앞 5행 미리보기 (값은 파일의 문자열 그대로, 빈 칸은 None)
class UploadSummary(BaseModel):
    filename: str                  # 사용자가 올린 원래 이름
    saved_filename: str            # backend/launcher/feature/data에 저장된 이름
    size_bytes: int
    row_count: int
    column_count: int
    columns: list[UploadColumn]
    preview_rows: list[dict[str, str | None]]
