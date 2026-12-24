from urllib.parse import quote

from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Request, Response

from ......use_cases.dtos.workspace_dto import MeetingRequest, MessageRequest, MoveRequest, WorkspaceAgent, WorkspaceState
from ......use_cases.interactors.workspace_interactor import MAX_FILE_BYTES, WorkspaceInteractor
from ......use_cases.ports.workspace_repository_port import (
    FileMissingError, InvalidFileError, MoveNotAllowedError, NotInMeetingError, UnknownAgentError, WorkspaceError,
)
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
    except InvalidFileError as error:
        raise HTTPException(400, str(error)) from error
    except FileMissingError as error:
        raise HTTPException(404, str(error)) from error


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


# 요청 본문이 곧 파일 내용이다. 제한을 넘으면 끝까지 읽지 않고 멈춘다 (크기 안내는 interactor가 한다)
@router.post("/files", response_model=WorkspaceState)
async def send_file(request: Request, filename: str = Query(min_length=1, max_length=255), workspace: WorkspaceInteractor = Depends(interactor)):
    content = bytearray()
    async for chunk in request.stream():
        content += chunk
        if len(content) > MAX_FILE_BYTES:
            break
    return await workspace.send_file(filename, bytes(content))


# 브라우저가 열지 않고 항상 내려받게 한다
@router.get("/files/{message_id}")
async def get_file(message_id: int, workspace: WorkspaceInteractor = Depends(interactor)):
    name, content = await workspace.get_file(message_id)
    return Response(content, media_type="application/octet-stream", headers={
        "Content-Disposition": f"attachment; filename*=UTF-8''{quote(name, safe='')}",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
    })
