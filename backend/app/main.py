"""FastAPI entrypoint bridging React frontend and Google Apps Script Web App."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

import httpx
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from .config import Settings, get_settings
from .gas_client import GasClient, GasServiceError, build_drive_fallback_urls
from .schemas import (
    ActionResponse,
    FileDecisionRequest,
    FilesResponse,
    PublicFileItem,
    RemoveFileRequest,
    ScanFileItem,
    ScanResponse,
    SetPasswordRequest,
    UnlockFileRequest,
    UnlockFileResponse,
)
from .security import hash_password, verify_admin_token, verify_password


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    async with httpx.AsyncClient(
        follow_redirects=True,
        timeout=httpx.Timeout(settings.gas_timeout_seconds),
    ) as client:
        app.state.http_client = client
        yield


settings = get_settings()

app = FastAPI(
    title="Drive Vault Bridge API",
    description="Cầu nối bảo mật giữa giao diện React và Google Apps Script Web App (seen.js).",
    version="1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


def get_gas_client(
    cfg: Settings = Depends(get_settings),
) -> GasClient:
    http_client: httpx.AsyncClient = app.state.http_client
    return GasClient(
        http_client=http_client,
        gas_url=cfg.gas_url,
        owner_email=cfg.owner_email,
    )


def _require_admin_token(provided_token: str, cfg: Settings) -> None:
    if not cfg.admin_token:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ADMIN_TOKEN chưa được cấu hình trên máy chủ.",
        )
    if not verify_admin_token(provided_token, cfg.admin_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Mã adminToken không hợp lệ.",
        )


def _to_public_file(record: dict) -> PublicFileItem:
    is_protected = bool(record.get("isProtected") or record.get("passwordHash"))
    file_id = record["id"]

    if is_protected:
        view_url = None
        download_url = None
    else:
        fallback_view, fallback_download = build_drive_fallback_urls(file_id)
        view_url = record.get("viewUrl") or fallback_view
        download_url = record.get("downloadUrl") or fallback_download

    return PublicFileItem(
        id=file_id,
        name=record.get("name") or file_id,
        extension=record.get("extension"),
        type=record.get("type"),
        mimeType=record.get("mimeType"),
        size=record.get("size"),
        status="approved",
        isProtected=is_protected,
        viewUrl=view_url,
        downloadUrl=download_url,
        thumbnailUrl=record.get("thumbnailUrl"),
        folderName=record.get("folderName"),
        createdAt=record.get("createdAt"),
        updatedAt=record.get("updatedAt"),
    )


@app.get("/", tags=["Health"])
async def root() -> dict[str, str]:
    return {"status": "ok", "service": "Drive Vault Bridge API"}


@app.get("/api/health", tags=["Health"])
async def health_check(cfg: Settings = Depends(get_settings)) -> dict[str, object]:
    return {
        "status": "ok",
        "gasConfigured": bool(cfg.gas_url),
        "adminTokenConfigured": bool(cfg.admin_token),
        "ownerEmail": cfg.owner_email or None,
    }


@app.get(
    "/api/files",
    response_model=FilesResponse,
    response_model_exclude_none=True,
    tags=["Files"],
)
async def list_approved_files(
    gas: GasClient = Depends(get_gas_client),
) -> FilesResponse:
    """Return approved files with passwordHash stripped and locked URLs hidden."""
    try:
        records = await gas.list_files()
    except GasServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    approved = [
        _to_public_file(record)
        for record in records
        if record.get("id") and record.get("status") == "approved"
    ]
    return FilesResponse(files=approved, count=len(approved))


@app.get(
    "/api/scan",
    response_model=ScanResponse,
    response_model_exclude_none=True,
    tags=["Files"],
)
async def scan_vault_source(
    gas: GasClient = Depends(get_gas_client),
) -> ScanResponse:
    """Scan Vault_source for new files not yet tracked in Google Sheet."""
    try:
        records = await gas.scan_new_files()
    except GasServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    new_files = [
        ScanFileItem(
            id=record["id"],
            name=record.get("name") or record["id"],
            extension=record.get("extension"),
            type=record.get("type"),
            mimeType=record.get("mimeType"),
            size=record.get("size"),
            viewUrl=record.get("viewUrl"),
            downloadUrl=record.get("downloadUrl"),
            thumbnailUrl=record.get("thumbnailUrl"),
            folderName=record.get("folderName"),
            createdAt=record.get("createdAt"),
            updatedAt=record.get("updatedAt"),
        )
        for record in records
        if record.get("id")
    ]
    return ScanResponse(files=new_files, count=len(new_files))


@app.post(
    "/api/files/decision",
    response_model=ActionResponse,
    tags=["Admin"],
)
async def decide_file(
    payload: FileDecisionRequest,
    cfg: Settings = Depends(get_settings),
    gas: GasClient = Depends(get_gas_client),
) -> ActionResponse:
    """Approve (optionally password-protected) or ignore a scanned file."""
    _require_admin_token(payload.adminToken, cfg)

    password_hash: str | None = None
    if payload.decision == "approve" and payload.password:
        password_hash = hash_password(payload.password)

    metadata: dict[str, object] = {
        "name": payload.name,
        "extension": payload.extension,
        "type": payload.type,
        "mimeType": payload.mimeType,
        "size": payload.size,
        "updatedAt": payload.updatedAt,
        "viewUrl": payload.viewUrl,
        "downloadUrl": payload.downloadUrl,
    }

    # If the caller didn't supply metadata, fill it from scan/list so Sheet rows stay complete
    if not metadata["name"] or not metadata["mimeType"] or not metadata["viewUrl"]:
        try:
            candidates = await gas.scan_new_files()
            match = next((item for item in candidates if item.get("id") == payload.id), None)
            if match is None:
                existing = await gas.list_files()
                match = next((item for item in existing if item.get("id") == payload.id), None)
            if match is not None:
                for key in list(metadata.keys()):
                    if not metadata[key] and match.get(key) is not None:
                        metadata[key] = match.get(key)
        except GasServiceError:
            pass

    try:
        result = await gas.submit_decision(
            file_id=payload.id,
            decision=payload.decision,
            password_hash=password_hash,
            metadata=metadata,
        )
    except GasServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    message = (
        "Đã duyệt file thành công."
        if payload.decision == "approve"
        else "Đã bỏ qua file (ignored)."
    )
    return ActionResponse(success=True, message=message, data=result)


@app.post(
    "/api/files/{file_id}/password",
    response_model=ActionResponse,
    tags=["Admin"],
)
async def update_file_password(
    file_id: str,
    payload: SetPasswordRequest,
    cfg: Settings = Depends(get_settings),
    gas: GasClient = Depends(get_gas_client),
) -> ActionResponse:
    """Set, change, or clear a file's passwordHash in Google Sheet via seen.js."""
    _require_admin_token(payload.adminToken, cfg)

    password_hash = hash_password(payload.password) if payload.password else ""

    try:
        result = await gas.set_password(
            file_id=file_id,
            password_hash=password_hash,
        )
    except GasServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    message = (
        "Đã cập nhật mật khẩu bảo vệ cho tài liệu."
        if password_hash
        else "Đã gỡ mật khẩu bảo vệ cho tài liệu."
    )
    return ActionResponse(success=True, message=message, data=result)


@app.post(
    "/api/files/{file_id}/unlock",
    response_model=UnlockFileResponse,
    tags=["Files"],
)
async def unlock_file(
    file_id: str,
    payload: UnlockFileRequest,
    gas: GasClient = Depends(get_gas_client),
) -> UnlockFileResponse:
    """Verify file password against stored hash and return view/download URLs."""
    try:
        records = await gas.list_files()
    except GasServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    target = next(
        (
            record
            for record in records
            if record.get("id") == file_id and record.get("status") == "approved"
        ),
        None,
    )
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy file đã duyệt.",
        )

    stored_hash = target.get("passwordHash")
    if target.get("isProtected") or stored_hash:
        if not stored_hash or not verify_password(payload.password, stored_hash):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Mật khẩu không chính xác.",
            )

    fallback_view, fallback_download = build_drive_fallback_urls(file_id)
    return UnlockFileResponse(
        viewUrl=target.get("viewUrl") or fallback_view,
        downloadUrl=target.get("downloadUrl") or fallback_download,
    )


@app.post(
    "/api/files/{file_id}/remove",
    response_model=ActionResponse,
    tags=["Admin"],
)
async def remove_file(
    file_id: str,
    payload: RemoveFileRequest,
    cfg: Settings = Depends(get_settings),
    gas: GasClient = Depends(get_gas_client),
) -> ActionResponse:
    """Mark a file as removed in Google Sheet without deleting it from Drive."""
    _require_admin_token(payload.adminToken, cfg)

    try:
        result = await gas.remove_file(file_id=file_id)
    except GasServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return ActionResponse(
        success=True,
        message="Đã gỡ file khỏi web (file gốc trên Google Drive được giữ nguyên).",
        data=result,
    )
