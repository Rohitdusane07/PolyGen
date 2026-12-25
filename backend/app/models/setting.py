from sqlalchemy import Column, String, Text
from app.database import Base


class AppSettingModel(Base):
    __tablename__ = "app_settings"

    key = Column(String(128), primary_key=True)
    value = Column(Text, nullable=False)
