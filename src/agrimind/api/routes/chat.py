"""
Chat routes for the Farmer Assistant chat interface.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from agrimind.database.connection import get_db
from agrimind.models.models import ChatSession, ChatMessage
from agrimind.schemas.schemas import (
    ChatMessageCreate, ChatMessageResponse, ChatSessionResponse
)
from agrimind.services.ai.openai_service import chat_with_ai

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/sessions", response_model=ChatSessionResponse)
def create_chat_session(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Create a new chat session."""
    session = ChatSession(user_id=user_id)
    db.add(session)
    db.commit()
    db.refresh(session)
    return ChatSessionResponse(
        id=session.id,
        user_id=session.user_id,
        title=session.title,
        created_at=session.created_at,
        updated_at=session.updated_at,
        messages=[]
    )


@router.get("/sessions", response_model=List[ChatSessionResponse])
def get_chat_sessions(
    user_id: str,
    db: Session = Depends(get_db)
):
    """Get all chat sessions for a user."""
    sessions = db.query(ChatSession).filter(
        ChatSession.user_id == user_id
    ).order_by(ChatSession.updated_at.desc()).limit(20).all()

    return [
        ChatSessionResponse(
            id=s.id,
            user_id=s.user_id,
            title=s.title,
            created_at=s.created_at,
            updated_at=s.updated_at,
            messages=[]
        )
        for s in sessions
    ]


@router.get("/sessions/{session_id}", response_model=ChatSessionResponse)
def get_chat_session(
    session_id: str,
    db: Session = Depends(get_db)
):
    """Get a specific chat session with messages."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    messages = db.query(ChatMessage).filter(
        ChatMessage.session_id == session_id
    ).order_by(ChatMessage.created_at).all()

    return ChatSessionResponse(
        id=session.id,
        user_id=session.user_id,
        title=session.title,
        created_at=session.created_at,
        updated_at=session.updated_at,
        messages=[
            ChatMessageResponse(
                id=m.id,
                session_id=m.session_id,
                role=m.role,
                content=m.content,
                created_at=m.created_at,
                metadata=m.metadata_json
            )
            for m in messages
        ]
    )


@router.post("/messages", response_model=ChatMessageResponse)
def send_message(
    message_data: ChatMessageCreate,
    db: Session = Depends(get_db)
):
    """
    Send a message to the Farmer Assistant and get an AI response.
    """
    # Verify session exists
    session = db.query(ChatSession).filter(
        ChatSession.id == message_data.session_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    # Save user message
    user_msg = ChatMessage(
        session_id=message_data.session_id,
        role="user",
        content=message_data.content
    )
    db.add(user_msg)
    db.commit()

    # Get conversation history
    history = db.query(ChatMessage).filter(
        ChatMessage.session_id == message_data.session_id
    ).order_by(ChatMessage.created_at).limit(20).all()

    messages_list = [
        {"role": m.role, "content": m.content}
        for m in history
    ]

    # Get AI response
    ai_response = chat_with_ai(messages_list)

    # Save AI response
    assistant_msg = ChatMessage(
        session_id=message_data.session_id,
        role="assistant",
        content=ai_response
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    # Update session title from first message
    if not session.title:
        session.title = message_data.content[:50]
        db.commit()

    return ChatMessageResponse(
        id=assistant_msg.id,
        session_id=assistant_msg.session_id,
        role=assistant_msg.role,
        content=assistant_msg.content,
        created_at=assistant_msg.created_at,
        metadata=assistant_msg.metadata_json
    )


@router.delete("/sessions/{session_id}")
def delete_chat_session(
    session_id: str,
    user_id: str,
    db: Session = Depends(get_db)
):
    """Delete a chat session."""
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id,
        ChatSession.user_id == user_id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    db.delete(session)
    db.commit()
    return {"message": "Chat session deleted"}
