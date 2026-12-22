"""Async HTTP client wrapper for Google Apps Script Web App (seen.js)."""

from __future__ import annotations

from typing import Any

import httpx


class GasServiceError(Exception):
    """Raised when communication with Google Apps Script fails."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _first_present(record: dict[str, Any], *keys: str) -> Any:
    for key in keys:
        if key in record and record[key] is not None:
            return record[key]
    return None


def _to_clean_str(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text if text else None


def normalize_file_record(raw: dict[str, Any]) -> dict[str, Any]:
    """Normalize a GAS file/row dict into a consistent internal structure."""
    file_id = _to_clean_str(_first_present(raw, "id", "fileId", "file_id")) or ""
    name = _to_clean_str(_first_present(raw, "name", "fileName", "file_name", "title")) or file_id
    password_hash = _to_clean_str(
        _first_present(raw, "passwordHash", "password_hash", "passHash")
    )
    status = (_to_clean_str(_first_present(raw, "status", "state")) or "").lower()

    view_url = _to_clean_str(
        _first_present(raw, "viewUrl", "view_url", "webViewLink", "previewUrl", "url")
    )
    download_url = _to_clean_str(
        _first_present(raw, "downloadUrl", "download_url", "webContentLink")
    )
    thumbnail_url = _to_clean_str(
        _first_present(raw, "thumbnailUrl", "thumbnail_url", "thumbnailLink")
    )

    is_protected_flag = _first_present(raw, "isProtected", "is_protected", "protected")
    if isinstance(is_protected_flag, str):
        is_protected_bool = is_protected_flag.strip().lower() in {"true", "1", "yes"}
    else:
        is_protected_bool = bool(is_protected_flag)

    return {
        "id": file_id,
        "name": name,
        "type": _to_clean_str(raw.get("type")),
        "mimeType": _to_clean_str(_first_present(raw, "mimeType", "mime_type")),
        "size": _first_present(raw, "size", "fileSize", "file_size"),
        "status": status,
        "passwordHash": password_hash,
        "isProtected": bool(password_hash) or is_protected_bool,
        "viewUrl": view_url,
        "downloadUrl": download_url,
        "thumbnailUrl": thumbnail_url,
        "folderName": _to_clean_str(_first_present(raw, "folderName", "folder_name", "folder")),
        "extension": _to_clean_str(_first_present(raw, "extension", "ext")),
        "createdAt": _to_clean_str(_first_present(raw, "createdAt", "created_at", "dateCreated")),
        "updatedAt": _to_clean_str(
            _first_present(raw, "updatedAt", "updated_at", "modifiedTime", "lastUpdated")
        ),
    }


def build_drive_fallback_urls(file_id: str) -> tuple[str, str]:
    """Build standard Google Drive view and direct download URLs from a file ID."""
    view_url = f"https://drive.google.com/file/d/{file_id}/view"
    download_url = f"https://drive.google.com/uc?export=download&id={file_id}"
    return view_url, download_url


class GasClient:
    """Client for calling the deployed Google Apps Script Web App."""

    def __init__(
        self,
        http_client: httpx.AsyncClient,
        gas_url: str,
        owner_email: str,
    ) -> None:
        self._client = http_client
        self._gas_url = gas_url
        self._owner_email = owner_email

    def _ensure_configured(self) -> None:
        if not self._gas_url:
            raise GasServiceError(
                "Biến môi trường GAS_URL chưa được cấu hình.",
                status_code=503,
            )

    def _parse_json_response(self, response: httpx.Response) -> Any:
        if response.status_code >= 400:
            raise GasServiceError(
                f"Google Apps Script trả về mã lỗi HTTP {response.status_code}.",
                status_code=502,
            )

        try:
            payload = response.json()
        except ValueError as exc:
            snippet = response.text[:200].strip().replace("\n", " ")
            raise GasServiceError(
                "Google Apps Script không trả về JSON hợp lệ "
                "(kiểm tra quyền triển khai Web App là 'Anyone'). "
                f"Phản hồi nhận được: {snippet!r}",
                status_code=502,
            ) from exc

        if isinstance(payload, dict):
            if payload.get("success") is False or payload.get("ok") is False:
                err_msg = (
                    payload.get("error")
                    or payload.get("message")
                    or "Google Apps Script từ chối yêu cầu."
                )
                raise GasServiceError(str(err_msg), status_code=502)
            if payload.get("error"):
                raise GasServiceError(str(payload["error"]), status_code=502)

        return payload

    def _extract_records(self, payload: Any, candidate_keys: tuple[str, ...]) -> list[dict[str, Any]]:
        if isinstance(payload, list):
            items = payload
        elif isinstance(payload, dict):
            items = None
            for key in candidate_keys:
                value = payload.get(key)
                if isinstance(value, list):
                    items = value
                    break
            if items is None:
                data_obj = payload.get("data")
                if isinstance(data_obj, dict):
                    for key in candidate_keys:
                        value = data_obj.get(key)
                        if isinstance(value, list):
                            items = value
                            break
            if items is None:
                raise GasServiceError(
                    "Định dạng danh sách từ Google Apps Script không hợp lệ.",
                    status_code=502,
                )
        else:
            raise GasServiceError(
                "Định dạng phản hồi từ Google Apps Script không hợp lệ.",
                status_code=502,
            )

        return [normalize_file_record(item) for item in items if isinstance(item, dict)]

    async def _request(self, method: str, **kwargs: Any) -> Any:
        self._ensure_configured()
        try:
            response = await self._client.request(method, self._gas_url, **kwargs)
        except httpx.TimeoutException as exc:
            raise GasServiceError(
                "Kết nối tới Google Apps Script bị quá thời gian chờ (timeout).",
                status_code=504,
            ) from exc
        except httpx.RequestError as exc:
            raise GasServiceError(
                f"Không thể kết nối tới Google Apps Script: {exc}",
                status_code=502,
            ) from exc

        return self._parse_json_response(response)

    async def list_files(self) -> list[dict[str, Any]]:
        """Fetch approved file rows stored in Google Sheet via GAS.

        seen.js filters status === 'approved' and may omit the `status` field in
        action=list responses, so omitted status defaults to 'approved' here.
        """
        payload = await self._request("GET", params={"action": "list"})
        records = self._extract_records(
            payload,
            ("items", "files", "rows", "data", "results"),
        )
        for record in records:
            if not record.get("status"):
                record["status"] = "approved"
        return records

    async def scan_new_files(self) -> list[dict[str, Any]]:
        """Scan the Vault_source Drive folder for new files not yet in the Sheet."""
        payload = await self._request("GET", params={"action": "scan"})
        return self._extract_records(
            payload,
            (
                "pending",
                "pendingFiles",
                "pending_files",
                "newFiles",
                "new_files",
                "files",
                "items",
                "rows",
                "data",
                "results",
            ),
        )

    async def submit_decision(
        self,
        *,
        file_id: str,
        decision: str,
        password_hash: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Forward an approve/ignore decision (with metadata & passwordHash only) to GAS."""
        meta = metadata or {}
        body: dict[str, Any] = {
            "action": "decision",
            "id": file_id,
            "decision": decision,
            "ownerEmail": self._owner_email,
            "name": meta.get("name") or "",
            "extension": meta.get("extension") or "",
            "type": meta.get("type") or "",
            "mimeType": meta.get("mimeType") or "",
            "size": meta.get("size") or "",
            "updatedAt": meta.get("updatedAt") or "",
            "viewUrl": meta.get("viewUrl") or "",
            "downloadUrl": meta.get("downloadUrl") or "",
            "passwordHash": password_hash or "",
        }
        payload = await self._request("POST", json=body)
        return payload if isinstance(payload, dict) else {"result": payload}

    async def set_password(
        self,
        *,
        file_id: str,
        password_hash: str | None = None,
    ) -> dict[str, Any]:
        """Update only the passwordHash column for an existing row via seen.js."""
        body: dict[str, Any] = {
            "action": "set_password",
            "id": file_id,
            "ownerEmail": self._owner_email,
            "passwordHash": password_hash or "",
        }
        payload = await self._request("POST", json=body)
        return payload if isinstance(payload, dict) else {"result": payload}

    async def remove_file(self, *, file_id: str) -> dict[str, Any]:
        """Ask GAS to mark a file as removed in Sheet without deleting it from Drive."""
        body: dict[str, Any] = {
            "action": "remove",
            "id": file_id,
            "ownerEmail": self._owner_email,
        }
        payload = await self._request("POST", json=body)
        return payload if isinstance(payload, dict) else {"result": payload}
