from abc import ABC, abstractmethod
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from .orchestrator_output_port import OrchestratorReply


# 앞서 주고받은 말 한 마디. "그거 요약해 줘"처럼 이어지는 말을 알아듣는 데 쓴다
class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(min_length=1, max_length=21000)


# POST /orchestrator/messages 요청
class OrchestratorRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatTurn] = Field(default=[], max_length=10)


class OrchestratorInputPort(ABC):
    @abstractmethod
    async def handle(self, request: OrchestratorRequest) -> OrchestratorReply:
        ...
