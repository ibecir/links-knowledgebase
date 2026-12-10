from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.team import Team
    from app.models.user import User

PERMISSIONS = ("view", "edit")


class LinkShare(Base):
    """A link shared with exactly one user or one team, as `view` or `edit`."""

    __tablename__ = "link_shares"
    __table_args__ = (
        CheckConstraint("(user_id IS NULL) <> (team_id IS NULL)", name="ck_link_shares_one_target"),
        CheckConstraint("permission IN ('view', 'edit')", name="ck_link_shares_permission"),
        UniqueConstraint("link_id", "user_id", name="uq_link_shares_link_user"),
        UniqueConstraint("link_id", "team_id", name="uq_link_shares_link_team"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    link_id: Mapped[int] = mapped_column(ForeignKey("links.id", ondelete="CASCADE"))
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    team_id: Mapped[int | None] = mapped_column(ForeignKey("teams.id", ondelete="CASCADE"), index=True)
    permission: Mapped[str] = mapped_column(String(10))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User | None"] = relationship()
    team: Mapped["Team | None"] = relationship()
