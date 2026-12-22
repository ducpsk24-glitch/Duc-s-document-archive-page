"""Pydantic schemas for API requests and sanitized responses."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PublicFileItem(BaseModel):
    """Sanitized file metadata returned to the React frontend.

    ``passwordHash`` is intentionally omitted from this model.
    For protected files (``isProtected=True``), ``viewUrl`` and ``downloadUrl``
    are kept as ``None`` and excluded from the JSON response.
    """

    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: str
    extension: str | None = None
    type: str | None = None
    mimeType: str | None = None
    size: int | str | None = None
    status: str = "approved"
    isProtected: bool = False
    viewUrl: str | None = None
    downloadUrl: str | None = None
    thumbnailUrl: str | None = None
    folderName: str | None = None
    createdAt: str | None = None
    updatedAt: str | None = None


class FilesResponse(BaseModel):
    files: list[PublicFileItem]
    count: int


class ScanFileItem(BaseModel):
    """Metadata of a newly discovered file inside Vault_source."""

    id: str
    name: str
    extension: str | None = None
    type: str | None = None
    mimeType: str | None = None
    size: int | str | None = None
    viewUrl: str | None = None
    downloadUrl: str | None = None
    thumbnailUrl: str | None = None
    folderName: str | None = None
    createdAt: str | None = None
    updatedAt: str | None = None


class ScanResponse(BaseModel):
    files: list[ScanFileItem]
    count: int


class FileDecisionRequest(BaseModel):
    id: str = Field(..., min_length=1, description="Google Drive file ID")
    decision: Literal["approve", "ignore"]
    adminToken: str = Field(..., min_length=1, description="Owner admin token")
    password: str | None = Field(
        default=None,
        description="Optional unlock password when approving a file",
    )
    name: str | None = None
    extension: str | None = None
    type: str | None = None
    mimeType: str | None = None
    size: int | str | None = None
    updatedAt: str | None = None
    viewUrl: str | None = None
    downloadUrl: str | None = None

    @field_validator("id", "adminToken")
    @classmethod
    def _strip_required(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Trường này không được để trống.")
        return stripped


class SetPasswordRequest(BaseModel):
    adminToken: str = Field(..., min_length=1, description="Owner admin token")
    password: str | None = Field(
        default=None,
        description="New unlock password (empty or omitted removes password protection)",
    )

    @field_validator("adminToken")
    @classmethod
    def _strip_token(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("adminToken không được để trống.")
        return stripped


class UnlockFileRequest(BaseModel):
    password: str = Field(..., min_length=1, description="Plaintext unlock password")


class UnlockFileResponse(BaseModel):
    viewUrl: str | None = None
    downloadUrl: str | None = None


class RemoveFileRequest(BaseModel):
    adminToken: str = Field(..., min_length=1, description="Owner admin token")

    @field_validator("adminToken")
    @classmethod
    def _strip_token(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("adminToken không được để trống.")
        return stripped


class ActionResponse(BaseModel):
    success: bool
    message: str
    data: dict[str, Any] | None = None
