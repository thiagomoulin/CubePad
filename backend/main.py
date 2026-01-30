from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import scipy.stats as stats
import numpy as np

# Requirements: fastapi, uvicorn, scipy, numpy

app = FastAPI()

class GroupData(BaseModel):
    name: str
    values: List[float]

class StatsRequest(BaseModel):
    groups: List[GroupData]

class StatsResponse(BaseModel):
    method: str
    p_value: Optional[float]
    statistic: Optional[float]
    df: Optional[float]
    message: str

@app.post("/calculate-stats", response_model=StatsResponse)
async def calculate_stats(request: StatsRequest):
    groups = request.groups
    
    # Filter out empty groups or groups with less than 2 values for stats
    valid_groups = [g.values for g in groups if len(g.values) > 1]
    
    if len(valid_groups) < 2:
        return StatsResponse(
            method="none", 
            p_value=None, 
            statistic=None, 
            df=None,
            message="Need at least 2 groups with ≥2 values to compute statistics."
        )

    try:
        if len(valid_groups) == 2:
            # T-Test (Independent)
            stat, p = stats.ttest_ind(valid_groups[0], valid_groups[1], equal_var=False) # Welch's t-test default
            return StatsResponse(
                method="t-test (Welch's)",
                p_value=float(p),
                statistic=float(stat),
                df=None, # Scipy doesn't always return df easily in this call signature
                message=f"Comparison between {groups[0].name} and {groups[1].name}"
            )
        else:
            # One-way ANOVA
            stat, p = stats.f_oneway(*valid_groups)
            return StatsResponse(
                method="One-way ANOVA",
                p_value=float(p),
                statistic=float(stat),
                df=None,
                message=f"Comparison across {len(valid_groups)} groups"
            )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
