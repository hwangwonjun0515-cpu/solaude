from fastapi import APIRouter, Cookie, Depends, HTTPException

from ......use_cases.dtos.workspace_dto import MeetingRequest, MessageRequest, MoveRequest, WorkspaceAgent, WorkspaceState
from ......use_cases.interactors.workspace_interactor import WorkspaceInteractor
from ......use_cases.ports.workspace_repository_port import MoveNotAllowedError, NotInMeetingError, UnknownAgentError, WorkspaceError
from .....outbound.repository.supabase_workspace_repository import SupabaseWorkspaceRepository

# 우리 팀 확인은 main.py에서 라우터를 등록할 때 붙인다
router = APIRouter(prefix="/workspace")


async def interactor(naebiseo_access: str = Cookie()):
    try:
        yield WorkspaceInteractor(SupabaseWorkspaceRepository(naebiseo_access))
    except WorkspaceError as error:
        raise HTTPException(502, str(error)) from error
    except NotInMeetingError as error:
        raise HTTPException(409, str(error)) from error
    except MoveNotAllowedError as error:
        raise HTTPException(403, str(error)) from error
    except UnknownAgentError as error:
        raise HTTPException(422, str(error)) from error


# 팀원 상태와 회의 대화 (화면이 몇 초마다 다시 부른다)
@router.get("/state", response_model=WorkspaceState)
async def get_state(workspace: WorkspaceInteractor = Depends(interactor)):
    return await workspace.get_state()


@router.get("/agents", response_model=list[WorkspaceAgent])
async def list_agents(workspace: WorkspaceInteractor = Depends(interactor)):
    return workspace.list_agents()


@router.post("/meeting", response_model=WorkspaceState)
async def set_meeting(data: MeetingRequest, workspace: WorkspaceInteractor = Depends(interactor)):
    return await workspace.set_meeting(data.joined, data.agent_name)


@router.post("/moves", response_model=WorkspaceState)
async def move_member(data: MoveRequest, workspace: WorkspaceInteractor = Depends(interactor)):
    return await workspace.move_member(data)


@router.post("/messages", response_model=WorkspaceState)
async def send_message(data: MessageRequest, workspace: WorkspaceInteractor = Depends(interactor)):
    return await workspace.send_message(data.content)
