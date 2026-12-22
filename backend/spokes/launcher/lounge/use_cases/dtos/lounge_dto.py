from pydantic import BaseModel


# 라운지 캐릭터 한 명: 일반 회원에게도 보이므로 이름·팀만 담는다 (이메일·권한은 내보내지 않는다)
class LoungeMember(BaseModel):
    id: int
    name: str
    team: str | None
