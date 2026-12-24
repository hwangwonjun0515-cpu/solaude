from fastapi import APIRouter, Cookie

from ....use_cases.ports.orchestrator_input_port import OrchestratorRequest
from ....use_cases.ports.orchestrator_output_port import OrchestratorReply
from ..agent.orchestrator_controller import OrchestratorController

# 주인 확인은 main.py에서 라우터를 등록할 때 붙인다
router = APIRouter(prefix="/orchestrator")


@router.post("/messages", response_model=OrchestratorReply)
async def send_message(data: OrchestratorRequest, naebiseo_access: str = Cookie()):
    return await OrchestratorController(naebiseo_access).handle(data)
