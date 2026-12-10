from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class Team(Base):
    """A group of users. Its owner is always one of its members."""

    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    owner: Mapped["User"] = relationship()
    memberships: Mapped[list["TeamMember"]] = relationship(
        back_populates="team", cascade="all, delete-orphan", passive_deletes=True
    )
    # Read-only view of the member users, ordered by email. Change membership via `memberships`.
    members: Mapped[list["User"]] = relationship(
        secondary="team_members", order_by="User.email", viewonly=True
    )


# One owner cannot have two teams whose names match ignoring case.
Index("uq_teams_owner_lower_name", Team.owner_id, func.lower(Team.name), unique=True)


class TeamMember(Base):
    """One user's membership of one team."""

    __tablename__ = "team_members"

    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True)

    team: Mapped[Team] = relationship(back_populates="memberships")
    user: Mapped["User"] = relationship()
