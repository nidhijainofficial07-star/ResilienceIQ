
from datetime import datetime

from sqlalchemy import Column, Integer, String, DateTime
from .database import Base


class Outage(Base):

    __tablename__ = "outages"

    id = Column(Integer, primary_key=True, index=True)

    node_id = Column(String, nullable=False)
    node_name = Column(String, nullable=False)

    service = Column(String, nullable=False)
    reason = Column(String, nullable=False)

    severity = Column(String, nullable=False)
    description = Column(String, default="")

    status = Column(
        String,
        default="Active",
        nullable=False
    )

    registered_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
