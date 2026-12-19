
from datetime import datetime
from pydantic import BaseModel, Field


class OutageCreate(BaseModel):
    node_id: str = Field(min_length=1)
    node_name: str = Field(min_length=1)
    service: str
    reason: str
    severity: str
    description: str = ""


class OutageResponse(BaseModel):
    id: int
    node_id: str
    node_name: str
    service: str
    reason: str
    severity: str
    description: str
    status: str
    registered_at: datetime

    class Config:
        from_attributes = True
class CascadeRequest(BaseModel):
    start_node_id: str = Field(min_length=1)