"""Cloudflare R2 storage helpers for persistent marketplace files."""
from pathlib import Path
from typing import Optional

import boto3
from boto3.exceptions import Boto3Error
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException

from agrimind.core.config import settings


def _r2_values() -> tuple[str, str, str, str]:
    return (
        settings.R2_ACCOUNT_ID,
        settings.R2_ACCESS_KEY_ID,
        settings.R2_SECRET_ACCESS_KEY,
        settings.R2_BUCKET_NAME,
    )


def is_r2_enabled() -> bool:
    values = _r2_values()
    configured = any(values)
    if settings.SOFTWARE_STORAGE_BACKEND == "r2" and not all(values):
        raise RuntimeError("Cloudflare R2 storage is required but its credentials are incomplete")
    if configured and not all(values):
        raise RuntimeError("Cloudflare R2 storage credentials must all be configured")
    if settings.SOFTWARE_STORAGE_BACKEND not in {"local", "r2"}:
        raise RuntimeError("SOFTWARE_STORAGE_BACKEND must be either 'local' or 'r2'")
    return settings.SOFTWARE_STORAGE_BACKEND == "r2" or all(values)


def validate_storage_configuration() -> None:
    is_r2_enabled()


def _client():
    account_id, access_key, secret_key, _ = _r2_values()
    if not all((account_id, access_key, secret_key, settings.R2_BUCKET_NAME)):
        raise RuntimeError("Cloudflare R2 storage is not fully configured")
    return boto3.client(
        "s3",
        endpoint_url=f"https://{account_id}.r2.cloudflarestorage.com",
        region_name="auto",
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        config=Config(signature_version="s3v4", retries={"max_attempts": 3, "mode": "standard"}),
    )


def storage_usage_bytes(excluding_key: Optional[str] = None) -> int:
    client = _client()
    paginator = client.get_paginator("list_objects_v2")
    return sum(
        int(item.get("Size", 0))
        for page in paginator.paginate(Bucket=settings.R2_BUCKET_NAME)
        for item in page.get("Contents", [])
        if item.get("Key") != excluding_key
    )


def ensure_storage_capacity(size_bytes: int, replacing_key: Optional[str] = None) -> None:
    try:
        used_bytes = storage_usage_bytes(excluding_key=replacing_key)
    except (Boto3Error, BotoCoreError, ClientError) as error:
        raise HTTPException(status_code=503, detail="Cloud file storage is temporarily unavailable") from error

    if size_bytes > settings.R2_STORAGE_LIMIT_BYTES - used_bytes:
        raise HTTPException(
            status_code=413,
            detail="This upload would exceed the configured free storage allowance",
        )


def upload_file(path: Path, key: str, content_type: str) -> None:
    try:
        _client().upload_file(
            str(path),
            settings.R2_BUCKET_NAME,
            key,
            ExtraArgs={"ContentType": content_type},
        )
    except (Boto3Error, BotoCoreError, ClientError) as error:
        raise HTTPException(status_code=503, detail="Cloud file storage is temporarily unavailable") from error


def upload_bytes(content: bytes, key: str, content_type: str) -> None:
    try:
        _client().put_object(
            Bucket=settings.R2_BUCKET_NAME,
            Key=key,
            Body=content,
            ContentType=content_type,
        )
    except (Boto3Error, BotoCoreError, ClientError) as error:
        raise HTTPException(status_code=503, detail="Cloud file storage is temporarily unavailable") from error


def presigned_file_url(
    key: str,
    *,
    download_name: Optional[str] = None,
    content_type: Optional[str] = None,
) -> str:
    parameters = {"Bucket": settings.R2_BUCKET_NAME, "Key": key}
    if download_name:
        parameters["ResponseContentDisposition"] = f'attachment; filename="{download_name}"'
    if content_type:
        parameters["ResponseContentType"] = content_type
    try:
        return _client().generate_presigned_url(
            "get_object",
            Params=parameters,
            ExpiresIn=900,
        )
    except (Boto3Error, BotoCoreError, ClientError) as error:
        raise HTTPException(status_code=503, detail="Cloud file storage is temporarily unavailable") from error


def delete_file(key: str) -> None:
    try:
        _client().delete_object(Bucket=settings.R2_BUCKET_NAME, Key=key)
    except (Boto3Error, BotoCoreError, ClientError) as error:
        raise HTTPException(status_code=503, detail="Cloud file storage is temporarily unavailable") from error