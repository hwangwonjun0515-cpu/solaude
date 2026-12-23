from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# /game-lab/routine 응답: 게임 개발실에 저장된 루틴 지시문. 저장된 적이 없으면 둘 다 null
class GameLabRoutine(BaseModel):
    content: str | None
    updated_at: datetime | None


class GameLabRoutineRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    content: str = Field(min_length=1, max_length=5000)
