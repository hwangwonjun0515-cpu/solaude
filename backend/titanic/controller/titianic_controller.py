from fastapi import APIRouter

router = APIRouter()

@router.get("/titanic")
async def get_titanic():
    # 타이타닉 화면의 통계 카드 데이터: 지금은 값을 모두 0으로 돌려준다
    return [
        {"label": "학습 데이터", "value": 0},
        {"label": "테스트 데이터", "value": 0},
        {"label": "학습 데이터 생존자", "value": 0},
        {"label": "학습 데이터 생존율", "value": 0},
    ]
