from typing import List
from pydantic import BaseModel


class DashboardStatsResponse(BaseModel):
    totalAssets: int
    successfulGenerations: int
    optimizedAssets: int
    totalExports: int
    storageUsedMb: float
    recentGenerations: int
