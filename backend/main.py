"""
InSilico BioAssist — FastAPI Backend Server
REST API for bioprocess optimization, prediction, and data management.
"""

import os
import sys
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from typing import Dict, List, Optional
import uvicorn

# Add parent to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from data.generator import BioprocessDataGenerator
from models.ml_engine import BioprocessMLEngine

# ---- App Setup ----
app = FastAPI(
    title="InSilico BioAssist API",
    description="Data-driven bioprocess optimization tool for academic and biotech labs",
    version="1.0.0"
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Global State ----
generator = BioprocessDataGenerator(seed=42)
ml_engine = BioprocessMLEngine(model_dir=os.path.join(os.path.dirname(__file__), 'saved_models'))

# Pre-generated datasets
datasets = {}
models_trained = {'yeast': False, 'ecoli': False}


# ---- Pydantic Models ----
class ProcessParams(BaseModel):
    temperature: float = Field(30.0, ge=20, le=42, description="Temperature in °C")
    ph: float = Field(6.5, ge=4.0, le=8.0, description="pH value")
    dissolved_oxygen: float = Field(30.0, ge=10, le=100, description="Dissolved oxygen in %")
    agitation_speed: float = Field(250.0, ge=100, le=1000, description="Agitation in RPM")
    feed_rate: float = Field(2.0, ge=0.1, le=10, description="Feed rate in g/L/h")
    substrate_conc: float = Field(50.0, ge=5, le=200, description="Substrate concentration in g/L")
    inoculum_size: float = Field(5.0, ge=1, le=20, description="Inoculum size in % v/v")
    incubation_time: float = Field(24.0, ge=2, le=72, description="Incubation time in hours")


class PredictionRequest(BaseModel):
    params: ProcessParams
    organism: str = Field('yeast', description="'yeast' or 'ecoli'")
    model_type: str = Field('rf', description="'rf', 'xgb', or 'nn'")


class OptimizationRequest(BaseModel):
    params: ProcessParams
    organism: str = Field('yeast')
    model_type: str = Field('rf')
    target: str = Field('biomass_yield')
    n_iterations: int = Field(200, ge=10, le=1000)


class ExperimentRecord(BaseModel):
    name: str
    organism: str
    params: ProcessParams
    results: Optional[Dict] = None
    notes: Optional[str] = None


# ---- Startup Events ----
@app.on_event("startup")
async def startup():
    """Generate datasets and train models on startup."""
    print("🧬 InSilico BioAssist starting up...")

    # Generate datasets
    print("📊 Generating synthetic datasets...")
    datasets['yeast'] = generator.generate_yeast_data(500)
    datasets['ecoli'] = generator.generate_ecoli_data(500)
    print(f"   ✅ Yeast: {len(datasets['yeast'])} samples")
    print(f"   ✅ E. coli: {len(datasets['ecoli'])} samples")

    # Try loading pre-trained models
    for org in ['yeast', 'ecoli']:
        if ml_engine.load_models(org):
            models_trained[org] = True
            print(f"   🧠 Loaded pre-trained {org} models")
        else:
            print(f"   🔄 Training {org} models...")
            ml_engine.train_all(datasets[org], org)
            ml_engine.save_models(org)
            models_trained[org] = True
            print(f"   ✅ {org.capitalize()} models trained and saved")

    print("🚀 InSilico BioAssist ready!")


# ---- API Routes ----

@app.get("/")
async def root():
    """Serve the frontend."""
    frontend_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'index.html')
    if os.path.exists(frontend_path):
        return FileResponse(frontend_path)
    return {"message": "InSilico BioAssist API v1.0", "status": "running"}


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "models_trained": models_trained,
        "datasets": {
            org: len(df) for org, df in datasets.items()
        }
    }


@app.get("/api/datasets/{organism}")
async def get_dataset(organism: str, limit: int = 50, offset: int = 0):
    """Get dataset samples."""
    if organism not in datasets:
        raise HTTPException(status_code=404, detail=f"Dataset '{organism}' not found")

    df = datasets[organism]
    total = len(df)
    page_data = df.iloc[offset:offset + limit]

    return {
        "organism": organism,
        "total": total,
        "offset": offset,
        "limit": limit,
        "columns": list(df.columns),
        "data": page_data.to_dict(orient='records')
    }


@app.get("/api/datasets/{organism}/stats")
async def get_dataset_stats(organism: str):
    """Get statistical summary of dataset."""
    if organism not in datasets:
        raise HTTPException(status_code=404, detail=f"Dataset '{organism}' not found")

    df = datasets[organism]
    stats = {}

    for col in df.columns:
        stats[col] = {
            'mean': round(float(df[col].mean()), 3),
            'std': round(float(df[col].std()), 3),
            'min': round(float(df[col].min()), 3),
            'max': round(float(df[col].max()), 3),
            'median': round(float(df[col].median()), 3)
        }

    return {"organism": organism, "n_samples": len(df), "statistics": stats}


@app.post("/api/predict")
async def predict(request: PredictionRequest):
    """Predict bioprocess outputs for given parameters."""
    org = request.organism
    if not models_trained.get(org, False):
        raise HTTPException(status_code=503, detail=f"Models for '{org}' not yet trained")

    params = request.params.dict()
    predictions = ml_engine.predict(params, org, request.model_type)

    return {
        "organism": org,
        "model_type": request.model_type,
        "input_params": params,
        "predictions": predictions
    }


@app.post("/api/optimize")
async def optimize(request: OptimizationRequest):
    """Find optimal bioprocess parameters."""
    org = request.organism
    if not models_trained.get(org, False):
        raise HTTPException(status_code=503, detail=f"Models for '{org}' not yet trained")

    params = request.params.dict()
    result = ml_engine.optimize(
        params, org, request.model_type,
        request.target, request.n_iterations
    )

    return {
        "organism": org,
        "model_type": request.model_type,
        "target": request.target,
        "current_params": params,
        **result
    }


@app.get("/api/models/{organism}")
async def get_model_metrics(organism: str):
    """Get model performance metrics."""
    if organism not in ml_engine.metrics:
        raise HTTPException(status_code=404, detail=f"No metrics for '{organism}'")

    return {
        "organism": organism,
        "metrics": ml_engine.metrics[organism]
    }


@app.get("/api/models/{organism}/importance")
async def get_feature_importance(organism: str, target: str = 'biomass_yield', model_type: str = 'rf'):
    """Get feature importance for a specific model."""
    importance = ml_engine.get_feature_importance(organism, target, model_type)

    if not importance:
        raise HTTPException(status_code=404, detail="Feature importance not available")

    return {
        "organism": organism,
        "target": target,
        "model_type": model_type,
        "features": importance
    }


@app.post("/api/simulate")
async def simulate_timecourse(params: ProcessParams, organism: str = 'yeast', duration: float = 48):
    """Run a fermentation time-course simulation."""
    tc = generator.generate_time_course(params.dict(), organism, duration)

    return {
        "organism": organism,
        "duration": duration,
        "params": params.dict(),
        "time_course": tc.to_dict(orient='records')
    }


# ---- Serve Static Frontend ----
frontend_dir = os.path.join(os.path.dirname(__file__), '..', 'frontend')
if os.path.exists(frontend_dir):
    app.mount("/css", StaticFiles(directory=os.path.join(frontend_dir, 'css')), name="css")
    app.mount("/js", StaticFiles(directory=os.path.join(frontend_dir, 'js')), name="js")


# ---- Run Server ----
if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
